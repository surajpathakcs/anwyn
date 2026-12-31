// What may be done, and what an invoice needs. Nothing here is pretend: your server can use it as it is, and has to,
// since a browser can send anything.
import { planOf } from "@/account/plans";
import type { Billing, PlanId } from "@/account/types";
import { dayFrom } from "./amounts";
import type { InvoiceDraft, InvoiceLine } from "./types";

/** The plan, and how it stands. */
export type Standing = Pick<Billing, "plan" | "status" | "until">;
/** Refused because of the plan. The pages then show an owner the way to Billing. */
export interface PlanRefusal {
  ok: false;
  reason: "not-allowed";
  message: string;
  isPlan: true;
}

/** How many invoices may go out in a month, as account/plans.ts promises. A plan that isn't here has no limit. */
const monthly: Partial<Record<PlanId, number>> = { solo: 3 };

const refuse = (message: string): PlanRefusal => ({ ok: false, reason: "not-allowed", message, isPlan: true });

/** A missed payment leaves until `until` to put it right, as Billing says. After that they can look, and not change. */
export const canChange = ({ status, until }: Standing): boolean =>
  status !== "ended" && !(status === "past-due" && until < dayFrom());

/** Ask this before anything is changed. Null when the plan allows it. */
export const refusal = (standing: Standing): PlanRefusal | null =>
  canChange(standing)
    ? null
    : refuse(
        `${standing.status === "ended" ? "Your plan has ended" : "Your plan hasn’t been paid for"}, so you can look but not change anything.`,
      );
/** Ask this before an invoice goes out. `sent` is how many already have this month. */
export function sendRefusal(standing: Standing, sent: number): PlanRefusal | null {
  const most = monthly[standing.plan];
  if (most === undefined || sent < most) return refusal(standing);
  return refuse(
    `${planOf(standing.plan).name} sends ${String(most)} invoices a month, and they’ve gone. Keep this one as a draft, or change the plan.`,
  );
}

type Errors = Record<string, string>;

/** What is wrong with it, from the top down, by the name of the field: client, email, due, what-0, amount-0 and so on. */
export function wrongWith({ client, email, due, lines }: InvoiceDraft, send: boolean): Errors {
  const errors: Errors = {};
  if (!client) errors.client = "Who is it for?";
  if (send && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "It needs a whole email address to go to";
  lines.forEach(({ what, amount }, i) => {
    // Not even in a draft: it would come back as nothing.
    if (amount === null) errors[`amount-${String(i)}`] = "Write it like 1,240.50";
    if (!send) return;
    if (!what) errors[`what-${String(i)}`] = "Say what it’s for";
    if (amount !== null && amount <= 0) errors[`amount-${String(i)}`] = "Give it a price";
  });
  if (!send) return errors;
  if (!due) errors.due = "Choose a day to be paid by";
  else if (due < dayFrom()) errors.due = "That day has gone. Choose one to come";
  return errors;
}
/** The lines once nothing is wrong with them. */
export const readable = (lines: InvoiceDraft["lines"]): InvoiceLine[] =>
  lines.map(({ what, amount }) => ({ what, amount: amount ?? 0 }));
