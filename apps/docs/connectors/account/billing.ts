// What people pay, on your server. Card details go to Stripe's own pages and never come here.
import Stripe from "stripe";
import { base } from "@/account/base";
import { planOf, plans, trialDays } from "@/account/plans";
import type { Billing, BillingStatus, Every, PlanId, Result } from "@/account/types";
import { auth } from "./auth";

const page = `${process.env.BETTER_AUTH_URL ?? "http://localhost:3000"}${base}/settings/billing`;
const DAY = 86_400_000;

let held: Stripe | null = null;
function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Set STRIPE_SECRET_KEY to take payments");
  held ??= new Stripe(key);
  return held;
}

/** The price in Stripe for a plan, such as STRIPE_PRICE_TEAM_MONTH. The browser only ever names the plan. */
function priceId(plan: PlanId, every: Every): string {
  const name = `STRIPE_PRICE_${plan}_${every}`.toUpperCase();
  const id = process.env[name];
  if (!id) throw new Error(`Set ${name} to a price from your Stripe dashboard`);
  return id;
}
export const isPlan = (plan: unknown): plan is PlanId => plans.some(({ id }) => id === plan);
export const isEvery = (every: unknown): every is Every => every === "month" || every === "year";

interface Company {
  id: string;
  createdAt: Date;
  plan: PlanId | null;
  every: Every | null;
  billing: BillingStatus | null;
  until: string | null;
  customer: string | null;
  subscription: string | null;
}
const byId = (id: string) => [{ field: "id", value: id }];
async function companyOf(id: string): Promise<Company> {
  const found = await (await auth.$context).adapter.findOne<Company>({ model: "organization", where: byId(id) });
  if (!found) throw new Error("No such company");
  return found;
}
async function keep(id: string, update: Partial<Company>): Promise<void> {
  await (await auth.$context).adapter.update({ model: "organization", where: byId(id), update });
}
const isoDay = (time: number): string => new Date(time).toISOString().slice(0, 10);

/** The plan as we last heard of it, with the card and the invoices from Stripe. */
export async function billingOf(id: string): Promise<Billing> {
  const company = await companyOf(id);
  const until = company.until ?? isoDay(new Date(company.createdAt).getTime() + trialDays * DAY);
  const known = company.billing ?? "trial";
  const billing: Billing = {
    plan: company.plan ?? "team",
    every: company.every ?? "month",
    status: known === "trial" && until < isoDay(Date.now()) ? "ended" : known,
    until,
    card: null,
    invoices: [],
  };
  if (!company.customer) return billing;

  const [cards, invoices] = await Promise.all([
    stripe().customers.listPaymentMethods(company.customer, { type: "card", limit: 1 }),
    stripe().invoices.list({ customer: company.customer, limit: 12 }),
  ]);
  const card = cards.data.at(0)?.card;
  if (card) {
    const expires = `${String(card.exp_month).padStart(2, "0")}/${String(card.exp_year).slice(-2)}`;
    billing.card = { brand: card.brand, last4: card.last4, expires };
  }
  billing.invoices = invoices.data
    .filter(({ status }) => status === "paid" || status === "open" || status === "uncollectible")
    .map((invoice) => ({
      id: invoice.number ?? invoice.id ?? "",
      day: isoDay(invoice.created * 1000),
      amount: invoice.total,
      status: invoice.status === "paid" ? "paid" : invoice.attempted ? "failed" : "due",
      url: invoice.hosted_invoice_url ?? "",
    }));
  return billing;
}

/** Whether there is a plan being paid for that can be changed, rather than bought anew. */
const isLive = (company: Company): company is Company & { subscription: string } =>
  company.subscription !== null && company.billing !== "ended" && company.billing !== "trial";

export async function changePlan(
  id: string,
  email: string,
  taken: number,
  { plan, every }: { plan: PlanId; every: Every },
): Promise<Result<{ to?: string }>> {
  const { name, seats } = planOf(plan);
  if (seats < taken) {
    return { ok: false, message: `${name} has room for ${String(seats)}, and you are ${String(taken)}.` };
  }
  const company = await companyOf(id);
  const price = priceId(plan, every);
  if (isLive(company)) {
    const now = await stripe().subscriptions.retrieve(company.subscription);
    try {
      const changed = await stripe().subscriptions.update(now.id, {
        items: [{ id: now.items.data[0].id, price }],
        cancel_at_period_end: false,
        payment_behavior: "error_if_incomplete",
        metadata: { company: id, plan, every },
      });
      await sync(changed);
    } catch (error) {
      if (!(error instanceof Stripe.errors.StripeCardError)) throw error;
      return { ok: false, message: "Your bank said no to this card. Nothing was taken, and your plan is as it was." };
    }
    return { ok: true, data: {} };
  }
  const checkout = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    ...(company.customer ? { customer: company.customer } : { customer_email: email }),
    subscription_data: { metadata: { company: id, plan, every } },
    success_url: `${page}?paid`,
    cancel_url: page,
  });
  return checkout.url ? { ok: true, data: { to: checkout.url } } : { ok: false, message: "Stripe gave us no page." };
}

export async function changeCard(id: string): Promise<Result<{ to: string }>> {
  const { customer } = await companyOf(id);
  if (!customer) return { ok: false, message: "Choose a plan first. You'll add a card as you pay for it." };
  const portal = await stripe().billingPortal.sessions.create({
    customer,
    return_url: page,
    flow_data: { type: "payment_method_update" },
  });
  return { ok: true, data: { to: portal.url } };
}

/** Stops at the end of what's paid, or carries on after all. */
export async function setEnding(id: string, ending: boolean, why = ""): Promise<Result<Billing>> {
  const company = await companyOf(id);
  if (!isLive(company)) return { ok: false, message: "There is no paid plan to change." };
  await sync(
    await stripe().subscriptions.update(company.subscription, {
      cancel_at_period_end: ending,
      ...(why ? { cancellation_details: { comment: why.slice(0, 500) } } : {}),
    }),
  );
  return { ok: true, data: await billingOf(id) };
}

/** For a company that is being deleted. */
export async function stopNow(id: string): Promise<void> {
  const company = await companyOf(id);
  if (isLive(company)) await stripe().subscriptions.cancel(company.subscription);
}

const statuses: Partial<Record<Stripe.Subscription.Status, BillingStatus>> = {
  trialing: "active",
  active: "active",
  past_due: "past-due",
  unpaid: "past-due",
  canceled: "ended",
  incomplete_expired: "ended",
};

/** Writes down what Stripe says about a subscription. */
export async function sync(subscription: Stripe.Subscription): Promise<void> {
  const { company, plan, every } = subscription.metadata;
  const status = statuses[subscription.status];
  if (!company || !isPlan(plan) || !isEvery(every) || !status) return;
  await keep(company, {
    plan,
    every,
    billing: status === "active" && subscription.cancel_at_period_end ? "ending" : status,
    until: isoDay((subscription.items.data[0]?.current_period_end ?? Date.now() / 1000) * 1000),
    customer: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
    subscription: subscription.id,
  });
}

/** Stripe's messages to you. Anything not signed by Stripe is turned away. */
export async function hearStripe(request: Request): Promise<Response> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("Set STRIPE_WEBHOOK_SECRET to hear from Stripe");
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response("Not from Stripe", { status: 400 });
  }
  if (event.type.startsWith("customer.subscription.")) {
    // Messages can come late or out of order, so ask how it stands now.
    const { id } = event.data.object as Stripe.Subscription;
    await sync(await stripe().subscriptions.retrieve(id));
  }
  return new Response(null, { status: 204 });
}
