// What people pay, on your server. Card details go to Stripe's own pages and never come here.
import Stripe from "stripe";
import { base } from "@/account/base";
import { planOf } from "@/account/plans";
import type { Billing, Every, PlanId, Result } from "@/account/types";
import { auth } from "./auth";
import { companyOf, isoDay, standingOf, takenIn, type CompanyRow } from "./company";
import { site } from "./email";
import { inTurn } from "./limits";
import { closePages, isRunning, keep, priceId, stripe, sync } from "./stripe";

const page = `${site}${base}/settings/billing`;

async function find(id: string): Promise<CompanyRow> {
  const found = await companyOf((await auth.$context).adapter, id);
  if (!found) throw new Error("No such company");
  return found;
}

/** The plan as we last heard of it. An owner gets the card and the invoices too, from Stripe. */
export async function billingOf(id: string, isOwner: boolean): Promise<Billing> {
  const company = await find(id);
  const billing: Billing = {
    plan: company.plan ?? "team",
    every: company.every ?? "month",
    ...standingOf(company),
    card: null,
    invoices: [],
  };
  if (!company.customer || !isOwner) return billing;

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
const isLive = (company: CompanyRow): company is CompanyRow & { subscription: string } =>
  company.subscription !== null && company.billing !== "ended" && company.billing !== "trial";

interface Choice {
  plan: PlanId;
  every: Every;
}
export async function changePlan(id: string, email: string, choice: Choice): Promise<Result<{ to?: string }>> {
  const { adapter } = await auth.$context;
  return inTurn(adapter, id, async () => {
    const { name, seats } = planOf(choice.plan);
    const taken = await takenIn(adapter, id);
    if (seats < taken) {
      return { ok: false, message: `${name} has room for ${String(seats)}, and you are ${String(taken)}.` };
    }
    const company = await find(id);
    if (company.billing === "past-due") {
      // Stripe would give credit for the rest of a period that hasn't been paid for.
      return { ok: false, message: "Your last payment didn't go through. Pay that first, then change your plan." };
    }
    return isLive(company) ? switchPlan(company, choice) : buyPlan(company, email, choice);
  });
}

/** The difference is paid at once, or the plan stays as it was. A smaller plan leaves credit for the next bills. */
async function switchPlan(
  { id, subscription }: CompanyRow & { subscription: string },
  { plan, every }: Choice,
): Promise<Result<{ to?: string }>> {
  const now = await stripe().subscriptions.retrieve(subscription);
  try {
    const changed = await stripe().subscriptions.update(now.id, {
      items: [{ id: now.items.data[0].id, price: priceId(plan, every) }],
      cancel_at_period_end: false,
      proration_behavior: "always_invoice",
      payment_behavior: "error_if_incomplete",
      metadata: { company: id, plan, every },
    });
    await sync(changed);
  } catch (error) {
    // Stripe's answer when the payment fails, or when the bank wants to ask the person first.
    if (!(error instanceof Stripe.errors.StripeError) || error.statusCode !== 402) throw error;
    return { ok: false, message: "Your bank said no to this card. Nothing was taken, and your plan is as it was." };
  }
  return { ok: true, data: {} };
}

async function buyPlan(
  { id, customer: known }: CompanyRow,
  email: string,
  { plan, every }: Choice,
): Promise<Result<{ to?: string }>> {
  const customer = known ?? (await stripe().customers.create({ email, metadata: { company: id } })).id;
  if (!known) await keep(id, { customer });
  // One page to pay on at a time, or two could both be paid.
  await closePages(customer);
  // One may have been paid a moment ago, before Stripe's message about it came.
  const { data } = await stripe().subscriptions.list({ customer, limit: 10 });
  const paid = data.find(isRunning);
  if (paid) {
    await sync(paid);
    return { ok: true, data: {} };
  }
  const metadata = { company: id, plan, every };
  const checkout = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId(plan, every), quantity: 1 }],
    customer,
    metadata,
    subscription_data: { metadata },
    success_url: `${page}?paid`,
    cancel_url: page,
  });
  return checkout.url ? { ok: true, data: { to: checkout.url } } : { ok: false, message: "Stripe gave us no page." };
}

export async function changeCard(id: string): Promise<Result<{ to: string }>> {
  const { customer, subscription } = await find(id);
  if (!customer || !subscription) {
    return { ok: false, message: "Choose a plan first. You'll add a card as you pay for it." };
  }
  const portal = await stripe().billingPortal.sessions.create({
    customer,
    return_url: page,
    flow_data: { type: "payment_method_update" },
  });
  return { ok: true, data: { to: portal.url } };
}

/** Stops at the end of what's paid, or carries on after all. */
export async function setEnding(id: string, ending: boolean, why = ""): Promise<Result<Billing>> {
  return inTurn((await auth.$context).adapter, id, async () => {
    const company = await find(id);
    if (!isLive(company)) return { ok: false, message: "There is no paid plan to change." };
    await sync(
      await stripe().subscriptions.update(company.subscription, {
        cancel_at_period_end: ending,
        ...(why ? { cancellation_details: { comment: why.slice(0, 500) } } : {}),
      }),
    );
    return { ok: true, data: await billingOf(id, true) };
  });
}

/** For a company that is being deleted: no page left to pay on, and nothing left to pay. */
export async function stopNow(id: string): Promise<void> {
  const { customer } = await find(id);
  if (!customer) return;
  await closePages(customer);
  for await (const { id: one } of stripe().subscriptions.list({ customer, limit: 100 })) {
    await stripe().subscriptions.cancel(one);
  }
}
