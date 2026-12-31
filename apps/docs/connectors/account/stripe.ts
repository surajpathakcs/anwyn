// What Stripe says about who pays for what, and how it's written down here. Every company has one customer in Stripe, and
// one subscription at most.
import Stripe from "stripe";
import { planOf, plans } from "@/account/plans";
import type { Every, PlanId } from "@/account/types";
import { auth } from "./auth";
import { companyOf, isoDay, type CompanyRow } from "./company";
import { inTurn } from "./limits";

let held: Stripe | null = null;
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Set STRIPE_SECRET_KEY to take payments");
  // Its own patience is 80 seconds a request, and others wait for their turn meanwhile.
  held ??= new Stripe(key, { timeout: 10_000, maxNetworkRetries: 1 });
  return held;
}

const everies: readonly Every[] = ["month", "year"];
export const isPlan = (plan: unknown): plan is PlanId => plans.some(({ id }) => id === plan);
export const isEvery = (every: unknown): every is Every => everies.some((one) => one === every);

const priceName = (plan: PlanId, every: Every): string => `STRIPE_PRICE_${plan}_${every}`.toUpperCase();
/** The price in Stripe for a plan, such as STRIPE_PRICE_TEAM_MONTH. The browser only ever names the plan. */
export function priceId(plan: PlanId, every: Every): string {
  const name = priceName(plan, every);
  const id = process.env[name];
  if (!id) throw new Error(`Set ${name} to a price from your Stripe dashboard`);
  return id;
}
/** The plan they're charged for. The note made when it was bought is for prices you've since replaced. */
function boughtIn({ items, metadata }: Stripe.Subscription): { plan: PlanId; every: Every } | null {
  const price = items.data.at(0)?.price.id;
  for (const { id: plan } of plans) {
    for (const every of everies) if (price && process.env[priceName(plan, every)] === price) return { plan, every };
  }
  const { plan, every } = metadata;
  return isPlan(plan) && isEvery(every) ? { plan, every } : null;
}

const statuses: Partial<Record<Stripe.Subscription.Status, CompanyRow["billing"]>> = {
  trialing: "active",
  active: "active",
  past_due: "past-due",
  unpaid: "past-due",
  canceled: "ended",
  incomplete_expired: "ended",
};
export const isRunning = ({ status }: Stripe.Subscription): boolean => (statuses[status] ?? "ended") !== "ended";

export async function keep(id: string, update: Partial<CompanyRow>): Promise<void> {
  await (await auth.$context).adapter.update({ model: "organization", where: [{ field: "id", value: id }], update });
}

/** Ends one that shouldn't be there. What was paid for it goes to the customer's balance, and comes off their next bills. */
async function stopExtra({ id, metadata }: Stripe.Subscription): Promise<void> {
  console.warn(`Stripe: ${id} was one too many for ${metadata.company}. It's stopped. Refund it if they'd rather.`);
  await stripe().subscriptions.cancel(id, { prorate: true, invoice_now: true });
}

/** Writes down what Stripe says about a subscription. Call it in the company's turn. */
export async function sync(subscription: Stripe.Subscription): Promise<void> {
  const { company: id } = subscription.metadata;
  const status = statuses[subscription.status];
  const bought = boughtIn(subscription);
  if (!id || !bought || !status) return;
  const company = await companyOf((await auth.$context).adapter, id);
  const customer = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  // Paid just as the company was being deleted.
  if (!company) return isRunning(subscription) ? stopExtra(subscription) : undefined;
  if (company.customer && company.customer !== customer) return;
  if (company.subscription && company.subscription !== subscription.id) {
    // News of an old one mustn't end the one they have now.
    if (!isRunning(subscription)) return;
    if (isRunning(await stripe().subscriptions.retrieve(company.subscription))) return stopExtra(subscription);
  }
  await keep(id, {
    ...bought,
    billing: status,
    ending: subscription.cancel_at_period_end,
    until: isoDay((subscription.items.data[0]?.current_period_end ?? Date.now() / 1000) * 1000),
    customer,
    subscription: subscription.id,
  });
}

/** Shuts the payment pages a customer has open, or only those for plans with too few seats. */
export async function closePages(customer: string, needed = Infinity): Promise<void> {
  for await (const { id, metadata } of stripe().checkout.sessions.list({ customer, status: "open", limit: 100 })) {
    const plan = metadata?.plan;
    if (!isPlan(plan) || planOf(plan).seats < needed) await stripe().checkout.sessions.expire(id);
  }
}
export async function closeSmallPages(id: string, needed: number): Promise<void> {
  const company = await companyOf((await auth.$context).adapter, id);
  // Once there's a subscription, the plan changes at once and no page is needed.
  if (company?.customer && (company.billing ?? "trial") === "trial") await closePages(company.customer, needed);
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
    const { id, metadata } = event.data.object as Stripe.Subscription;
    if (metadata.company) {
      // Messages can come late or out of order, so ask how it stands now, and only once it's this one's turn.
      await inTurn((await auth.$context).adapter, metadata.company, async () =>
        sync(await stripe().subscriptions.retrieve(id)),
      );
    }
  }
  return new Response(null, { status: 204 });
}
