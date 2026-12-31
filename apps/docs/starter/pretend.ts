// The books behind data.ts, invented and kept in this browser, each company's apart. Delete it, and who.ts, once your server is in.
import type { DataTablePart, DataTableQuery } from "anwyn/data-table";
import type { ApiKey } from "@/sections/api-keys";
import { dayFrom } from "./amounts";
import { newId } from "./ids";
import type { Standing } from "./rules";
import type { Invoice, InvoiceLine, Overview } from "./types";
import { who, type Who } from "./who";

/** An invoice as it's kept. What it comes to, and whether it's late, is worked out when it's read. */
export interface Kept extends Omit<Invoice, "total" | "status"> {
  isExample?: boolean;
}
interface Books {
  invoices: Kept[];
  keys: ApiKey[];
  /** Null until they've read it. */
  reminder: string | null;
  isStartHidden: boolean;
}

const KEY = "starter-demo";
const empty: Books = { invoices: [], keys: [], reminder: null, isStartHidden: false };

// Whose books were opened last. In this browser that's always whoever is asking.
let now: Who | null = null;
function shelf(): Record<string, Books> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, Books>;
  } catch {
    return {};
  }
}
// For a private window, which may refuse to keep anything.
let held: Record<string, Books> = {};

/** The books of whoever is signed in, or null if nobody is. */
export async function open(signal?: AbortSignal): Promise<Books | null> {
  now = await who(signal);
  return now && found(now);
}
/** Someone who joins a company that's been here a while finds its books full. */
const found = ({ shelf: name, role }: Who): Books =>
  shelf()[name] ?? held[name] ?? (role === "owner" ? empty : { ...empty, invoices: examples(), isStartHidden: true });

/** Changes the books that are open. */
export function put(change: Partial<Books>): void {
  if (!now) return;
  const [device] = now.shelf.split(" ");
  const others = Object.entries(shelf()).filter(([name]) => name.startsWith(device));
  held = { ...Object.fromEntries(others), [now.shelf]: { ...found(now), ...change } };
  try {
    localStorage.setItem(KEY, JSON.stringify(held));
  } catch {
    // It works until the page closes.
  }
}
export const isLead = (): boolean => now?.role !== "member";
/** Of the company whose books are open. */
export const standing = (): Standing => now?.standing ?? { plan: "team", status: "ended", until: "" };
export const sentThisMonth = ({ invoices }: Books): number =>
  invoices.filter(({ sent, isExample }) => !isExample && sent?.startsWith(dayFrom().slice(0, 7))).length;

const total = (lines: readonly InvoiceLine[]): number => lines.reduce((sum, { amount }) => sum + amount, 0);
export const seen = (kept: Kept): Invoice => ({
  ...kept,
  total: total(kept.lines),
  status: kept.paid ? "paid" : !kept.sent ? "draft" : kept.due < dayFrom() ? "late" : "sent",
});
export const numberAfter = (invoices: readonly Kept[]): string =>
  String(Math.max(0, ...invoices.map(({ number }) => Number(number))) + 1).padStart(4, "0");
export const secretKey = (): string => `fl_live_${newId()}`;

export function overviewOf({ invoices, isStartHidden, reminder }: Books): Overview {
  const all = invoices.map(seen);
  const inOrder = all.toSorted((a, b) => a.due.localeCompare(b.due));
  const late = inOrder.filter(({ status }) => status === "late");
  const next = inOrder.filter(({ status }) => status === "sent");
  const sum = (some: Invoice[]): number => some.reduce((pence, one) => pence + one.total, 0);
  const [year, month] = dayFrom().split("-").map(Number);
  const months = Array.from({ length: 6 }, (_, i) => {
    const first = new Date(Date.UTC(year, month - 6 + i, 1));
    const paid = sum(all.filter((one) => one.paid?.startsWith(first.toISOString().slice(0, 7))));
    return { month: first.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), paid: paid / 100 };
  });
  return {
    count: all.length,
    owed: sum(late) + sum(next),
    late: sum(late),
    paidThisMonth: Math.round(months[5].paid * 100),
    paidLastMonth: Math.round(months[4].paid * 100),
    months,
    nudge: late.slice(0, 5),
    next: next.slice(0, 5),
    start: {
      isHidden: isStartHidden,
      hasSent: invoices.some(({ sent, isExample }) => sent && !isExample),
      hasReadReminder: reminder !== null,
    },
  };
}
export function search({ invoices }: Books, query: DataTableQuery): DataTablePart<Invoice> {
  const words = query.search.toLowerCase().split(/\s+/).filter(Boolean);
  const { status, due } = query.filters;
  const found = invoices.map(seen).filter((one) => {
    const text = `${one.client} ${one.email} ${one.number}`.toLowerCase();
    return (
      words.every((word) => text.includes(word)) &&
      (status?.kind !== "choice" || status.values.includes(one.status)) &&
      (due?.kind !== "date" || ((!due.from || one.due >= due.from) && (!due.to || one.due <= due.to)))
    );
  });
  const by = (["client", "number", "status", "total", "due"] as const).find((id) => id === query.sort?.column);
  if (by) {
    const way = query.sort?.direction === "desc" ? -1 : 1;
    found.sort((a, b) => way * (by === "total" ? a.total - b.total : a[by].localeCompare(b[by])));
  }
  return { rows: found.slice(query.offset, query.offset + query.limit), total: found.length };
}

/** Each client, who to write to, what they usually order, and how many days they take to pay. */
const clients: [name: string, email: string, work: string[], slow: number][] = [
  ["Harbour Coffee", "maya@harbourcoffee.example", ["Menu and signs", "Loyalty cards"], 3],
  ["North Wall Climbing", "joe@northwall.example", ["Website, second half", "Route maps"], 26],
  ["Fern & Daughters", "ada@fernanddaughters.example", ["Packaging", "Seed labels"], 11],
  ["Tidewater Books", "sam@tidewater.example", ["Window posters", "Summer catalogue"], 9],
  ["Lowen Bakery", "piran@lowen.example", ["Shop front", "Paper bags"], 14],
  ["Marram Hotel", "ines@marramhotel.example", ["Photographs, two days", "Room guide"], 21],
  ["Saltmarsh Records", "kit@saltmarsh.example", ["Record sleeve", "Tour poster"], 17],
];

/** Half a year of a small studio's invoices, counted back from today. */
export function examples(): Kept[] {
  return Array.from({ length: 46 }, (_, i): Kept => {
    const [client, email, work, slow] = clients[(i * 3 + Math.floor(i / 7)) % clients.length];
    const age = Math.round(i * 4.1) + (i % 3);
    const terms = i % 4 === 1 ? 7 : 14;
    const took = slow + ((i * 5) % 7);
    const isPaid = age > took && !(i > 4 && i < 16 && i % 5 === 1);
    const lines = [{ what: work[i % 2], amount: 24_000 + ((i * 13) % 31) * 6_000 }];
    if (i % 3 === 0) lines.push({ what: "Changes after the first round", amount: 9_500 + (i % 5) * 2_000 });
    return {
      id: `example-${String(i)}`,
      number: String(188 - i).padStart(4, "0"),
      client,
      email,
      lines,
      due: dayFrom(terms - age),
      sent: i === 0 ? null : dayFrom(-age),
      reminded: !isPaid && age > terms + 9 ? dayFrom(terms + 7 - age) : null,
      paid: isPaid && i > 0 ? dayFrom(took - age) : null,
      isExample: true,
    };
  });
}

/** Stands in for a model. */
export function answerTo(question: string): string {
  if (/plan|price|cost|trial/i.test(question))
    return "Every plan starts with **14 days free**, and no card is needed for that. The prices are on the pricing page, and the owner can change or stop under **Billing**.";
  if (/team|invite|accountant|colleague/i.test(question))
    return "Open **Team** and invite them by email. A member works on invoices. An admin can also invite people and make keys. Only the owner changes the plan.";
  return "Open **Invoices**, then **Reminder words**. Change what it says and save it, and every reminder after that uses your words.\n\nTo send one, choose the invoices that are late and press **Send a reminder**. You have a few seconds to take it back.";
}
