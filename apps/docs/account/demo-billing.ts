// The pretend backend's plan and payments. Delete it with demo.ts.
import { base } from "./base";
import { DAY, day, happens, ok, read, signedOut, someone, travel, write } from "./demo-store";
import { planOf, priceOf, trialDays } from "./plans";
import type { AccountApi, Billing, Every, PlanId, Result } from "./types";

export const visa = { brand: "Visa", last4: "4242", expires: "08/29" };
export const trial = (plan: PlanId = "team"): Billing => ({
  plan,
  every: "month",
  status: "trial",
  until: day(trialDays * DAY),
  card: null,
  invoices: [],
});

/** The plan as it stands today. A trial, or a plan that was stopped, ends by itself. */
export function billingNow(): Billing {
  const kept = read().billing ?? trial();
  const isOver = (kept.status === "trial" || kept.status === "ending" || kept.isEnding) && kept.until < day();
  return isOver ? { ...kept, status: "ended", isEnding: false } : kept;
}
/** A trial has nothing to change or stop: it ends by itself. */
const isPaying = ({ status }: Billing): boolean => status !== "trial" && status !== "ended";
/** Whether anyone new can be let in. */
export const isPaidFor = (): boolean => !["past-due", "ended"].includes(billingNow().status);
const ownersOnly = {
  ok: false,
  reason: "not-allowed",
  message: "Only an owner can change the plan or the card.",
} as const;

export const demoBilling = {
  async getBilling() {
    const session = await someone(450);
    if (!session) return signedOut;
    const billing = billingNow();
    return ok(session.role === "owner" ? billing : { ...billing, card: null, invoices: [] });
  },
  async changePlan({ plan, every }) {
    const session = await someone(700);
    if (!session) return signedOut;
    if (session.role !== "owner") return ownersOnly;
    const taken = 1 + read().members.length + read().invites.length;
    if (planOf(plan).seats < taken) {
      return {
        ok: false,
        message: `${planOf(plan).name} has room for ${String(planOf(plan).seats)}, and you are ${String(taken)}.`,
      };
    }
    const now = billingNow();
    if (now.status === "past-due") {
      return { ok: false, message: "Your last payment didn't go through. Pay that first, then change your plan." };
    }
    if (now.status === "trial" || now.status === "ended" || !now.card) {
      return ok({ to: `${base}/pay?plan=${plan}&every=${every}` });
    }
    write({ billing: { ...now, plan, every, status: "active", isEnding: false } });
    return ok({});
  },
  async changeCard() {
    const session = await someone();
    if (!session) return signedOut;
    if (session.role !== "owner") return ownersOnly;
    const now = billingNow();
    if (!isPaying(now)) return { ok: false, message: "Choose a plan first. You'll add a card as you pay for it." };
    return ok({ to: `${base}/pay?plan=${now.plan}&every=${now.every}&card` });
  },
  async cancelPlan() {
    const session = await someone(800);
    if (!session) return signedOut;
    if (session.role !== "owner") return ownersOnly;
    const now = billingNow();
    if (!isPaying(now)) return { ok: false, message: "There is no paid plan to change." };
    write({ billing: { ...now, status: now.status === "past-due" ? "past-due" : "ending", isEnding: true } });
    return ok(billingNow());
  },
  async resumePlan() {
    const session = await someone();
    if (!session) return signedOut;
    if (session.role !== "owner") return ownersOnly;
    const now = billingNow();
    if (!isPaying(now)) return { ok: false, message: "There is no paid plan to change." };
    write({ billing: { ...now, status: now.status === "past-due" ? "past-due" : "active", isEnding: false } });
    return ok(billingNow());
  },
} satisfies Partial<AccountApi>;

/** What the pretend payment page does. With a real service this happens on its own page, and it tells your server. */
export async function pretendToPay(ask: { plan: PlanId; every: Every; cardOnly: boolean }): Promise<Result> {
  await travel(1400);
  const now = billingNow();
  if (happens("decline")) {
    return {
      ok: false,
      message: "Your bank said no to this card. Nothing was taken. Try another card, or ask your bank.",
    };
  }
  const isOwed = now.status === "past-due";
  const paid = {
    id: `F-${String(1042 + now.invoices.length)}`,
    day: day(),
    amount: priceOf(ask.plan, ask.every),
    status: "paid",
    url: "#invoice",
  } as const;
  write({
    billing: {
      plan: ask.plan,
      every: ask.every,
      // A new card settles what's owed. It doesn't start a plan that has stopped.
      status: !ask.cardOnly ? "active" : !isOwed ? now.status : now.isEnding ? "ending" : "active",
      isEnding: ask.cardOnly && now.isEnding,
      until: ask.cardOnly && (!isOwed || now.isEnding) ? now.until : day((ask.every === "year" ? 365 : 30) * DAY),
      card: visa,
      invoices: ask.cardOnly
        ? now.invoices.map((one) => ({ ...one, status: "paid" as const }))
        : [paid, ...now.invoices],
    },
  });
  return ok(undefined);
}
/** Puts the plan in the state a failed renewal leaves it in. */
export function failRenewal(): void {
  const now = billingNow();
  const failed = {
    id: `F-${String(1042 + now.invoices.length)}`,
    day: day(),
    amount: priceOf(now.plan, now.every),
    status: "failed",
    url: "#invoice",
  } as const;
  write({
    billing: { ...now, status: "past-due", until: day(7 * DAY), card: visa, invoices: [failed, ...now.invoices] },
  });
}
