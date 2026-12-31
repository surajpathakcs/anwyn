import type { DataTablePart, DataTableQuery } from "anwyn/data-table";

/** How the pretend server behind the wall is doing. */
export type Mode = "working" | "slow" | "down" | "empty";

export const modes: readonly { value: Mode; label: string; about: string }[] = [
  { value: "working", label: "Working", about: "Now stop it, and watch every part below." },
  { value: "slow", label: "Slow", about: "Nothing has answered yet. Each part says so, and holds its place." },
  {
    value: "down",
    label: "Down",
    about: "Each part says what failed, and keeps your words. A second try gets through.",
  },
  { value: "empty", label: "Empty", about: "A new account, with nothing in it. Each part says what to do first." },
];

export interface Invoice {
  id: string;
  customer: string;
  status: "Paid" | "Due" | "Failed";
  amount: number;
}

const invoices: readonly Invoice[] = [
  { id: "INV-2041", customer: "Westgate Wellbeing", status: "Failed", amount: 59 },
  { id: "INV-2040", customer: "Harlow Climbing", status: "Paid", amount: 149 },
  { id: "INV-2039", customer: "Fernside Vets", status: "Due", amount: 59 },
  { id: "INV-2038", customer: "Otter & Finch", status: "Paid", amount: 29 },
  { id: "INV-2037", customer: "Northlight Studio", status: "Paid", amount: 149 },
];
export const allInvoices: DataTablePart<Invoice> = { rows: invoices, total: invoices.length };

export const wait = (time: number) => new Promise<void>((done) => setTimeout(done, time));

/** One request. Whoever asks a slow server waits until it's mended, and a second try gets through to one that's down. */
export async function ask(mode: Mode, tries: number): Promise<void> {
  // One of its own for each request. Shared, it would keep everyone who ever waited.
  if (mode === "slow") return new Promise(() => undefined);
  await wait(tries === 0 && mode === "down" ? 0 : 700);
  if (mode === "down" && tries === 0) throw new Error("The server is down");
}

/** The invoices as a server would answer: searched, ordered, and only as many as were asked for. */
export function find({ search, sort, offset, limit }: DataTableQuery): DataTablePart<Invoice> {
  const words = search.toLowerCase();
  const found = invoices.filter(({ id, customer }) => `${id} ${customer}`.toLowerCase().includes(words));
  if (sort) {
    const of = (invoice: Invoice) => invoice[sort.column as keyof Invoice];
    found.sort((a, b) => (of(a) < of(b) ? -1 : of(a) > of(b) ? 1 : 0) * (sort.direction === "asc" ? 1 : -1));
  }
  return { rows: found.slice(offset, offset + limit), total: found.length };
}
