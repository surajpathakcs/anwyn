// What the app's pages and your server say to each other.
export const statuses = ["draft", "sent", "late", "paid"] as const;
export type InvoiceStatus = (typeof statuses)[number];

export interface InvoiceLine {
  what: string;
  /** In pence, as every amount is. */
  amount: number;
}
export interface Invoice {
  id: string;
  number: string;
  client: string;
  email: string;
  lines: InvoiceLine[];
  total: number;
  status: InvoiceStatus;
  /** Days, as "2026-12-30". */
  due: string;
  sent: string | null;
  reminded: string | null;
  paid: string | null;
}
/** What the form sends. */
export interface InvoiceDraft extends Pick<Invoice, "client" | "email" | "due"> {
  /** Made when the form opens, and the same each time it's sent, so that a second try can't make a second invoice. */
  id: string;
  /** The amount is null when it was typed in a way we can't read. */
  lines: { what: string; amount: number | null }[];
}

export interface Overview {
  /** How many invoices there are. None, and the page is a welcome. */
  count: number;
  owed: number;
  late: number;
  paidThisMonth: number;
  paidLastMonth: number;
  /** Half a year, oldest first, in pounds. */
  months: { month: string; paid: number }[];
  /** Late, the latest first. */
  nudge: Invoice[];
  /** Not late yet, the soonest first. */
  next: Invoice[];
  /** What of the first steps is behind them. */
  start: { isHidden: boolean; hasSent: boolean; hasReadReminder: boolean };
}
