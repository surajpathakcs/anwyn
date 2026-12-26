"use client";

import { useRef, useState } from "react";
import { Badge } from "anwyn/badge";
import "anwyn/badge.css";
import { DataTable, type DataTableColumn, type DataTablePart, type DataTableQuery } from "anwyn/data-table";
import "anwyn/data-table.css";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

interface Invoice {
  id: string;
  customer: string;
  status: "Paid" | "Due" | "Failed";
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-2041", customer: "Westgate Wellbeing", status: "Failed", amount: 59 },
  { id: "INV-2040", customer: "Harlow Climbing", status: "Paid", amount: 149 },
  { id: "INV-2039", customer: "Fernside Vets", status: "Due", amount: 59 },
  { id: "INV-2038", customer: "Otter & Finch", status: "Paid", amount: 29 },
  { id: "INV-2037", customer: "Northlight Studio", status: "Paid", amount: 149 },
  { id: "INV-2036", customer: "Saltmarsh Bakery", status: "Paid", amount: 29 },
];

const tones = { Paid: "good", Due: "warn", Failed: "bad" } as const;
const columns: DataTableColumn<Invoice>[] = [
  { id: "id", header: "Invoice", width: 130 },
  { id: "customer", header: "Customer", width: 240 },
  {
    id: "status",
    header: "Status",
    width: 130,
    cell: ({ status }) => <Badge tone={tones[status]}>{status}</Badge>,
  },
  { id: "amount", header: "Amount", width: 110, align: "end", cell: ({ amount }) => `£${String(amount)}` },
];
const keyOf = (invoice: Invoice): string => invoice.id;

const states = [
  { id: "ready", label: "Loaded", about: "Rows arrive, and searching asks your server." },
  { id: "waiting", label: "Waiting", about: "The server is slow. The page keeps its shape until it answers." },
  { id: "failed", label: "Failed", about: "The server is down. “Try again” gets through this time." },
  { id: "empty", label: "Empty", about: "There’s nothing yet, so it says what to do about that." },
] as const;
type State = (typeof states)[number]["id"];

/** One table, and a server that does what you tell it. */
export function States() {
  const [state, setState] = useState<State>("ready");
  const tries = useRef(0);

  const load = async (query: DataTableQuery, signal: AbortSignal): Promise<DataTablePart<Invoice>> => {
    const isFirst = tries.current++ === 0;
    if (state === "waiting") return new Promise(() => undefined);
    await new Promise((done) => setTimeout(done, isFirst ? 0 : 700));
    signal.throwIfAborted();
    if (state === "failed" && isFirst) throw new Error("The server is down");
    if (state === "empty") return { rows: [], total: 0 };
    const words = query.search.toLowerCase();
    const found = invoices.filter((invoice) => `${invoice.id} ${invoice.customer}`.toLowerCase().includes(words));
    if (query.sort) {
      const { column, direction } = query.sort;
      const of = (invoice: Invoice) => invoice[column as keyof Invoice];
      found.sort((a, b) => (of(a) < of(b) ? -1 : of(a) > of(b) ? 1 : 0) * (direction === "asc" ? 1 : -1));
    }
    return { rows: found.slice(query.offset, query.offset + query.limit), total: found.length };
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <Tabs
          label="What the server does"
          value={state}
          onValueChange={(id) => {
            tries.current = 0;
            setState(id as State);
          }}
          tabs={states.map(({ id, label }) => ({ id, label }))}
        />
        <p aria-live="polite" className="text-muted">
          {states.find(({ id }) => id === state)?.about}
        </p>
      </div>
      <div className="mt-6 min-h-[25rem]">
        <DataTable
          key={state}
          caption="Invoices"
          columns={columns}
          load={load}
          keyOf={keyOf}
          search
          pageSize={6}
          empty={state === "empty" ? "No invoices yet. The first one appears when a customer pays." : undefined}
        />
      </div>
    </div>
  );
}
