"use client";

import { useRef } from "react";
import { Badge } from "anwyn/badge";
import "anwyn/badge.css";
import { DataTable, type DataTableColumn } from "anwyn/data-table";
import "anwyn/data-table.css";
import { allInvoices, ask, find, type Invoice, type Mode } from "./server";

const tones = { Paid: "good", Due: "warn", Failed: "bad" } as const;
const columns: DataTableColumn<Invoice>[] = [
  { id: "customer", header: "Customer", width: 230 },
  { id: "id", header: "Invoice", width: 130 },
  {
    id: "status",
    header: "Status",
    width: 120,
    cell: ({ status }) => <Badge tone={tones[status]}>{status}</Badge>,
  },
  { id: "amount", header: "Amount", width: 110, align: "end", cell: ({ amount }) => `£${String(amount)}` },
];
const keyOf = (invoice: Invoice): string => invoice.id;

/** A table whose rows come from the pretend server. */
export function Invoices({ mode }: { mode: Mode }) {
  const tries = useRef(0);
  return (
    <DataTable
      caption="Invoices"
      columns={columns}
      load={async (query, signal) => {
        // One that's dropped straight away was never a try.
        await Promise.resolve();
        signal.throwIfAborted();
        await ask(mode, tries.current++);
        signal.throwIfAborted();
        return mode === "empty" ? { rows: [], total: 0 } : find(query);
      }}
      // The rows are in the page's own HTML, so nobody waits for them the first time.
      first={mode === "working" ? allInvoices : undefined}
      keyOf={keyOf}
      search
      pageSize={5}
      locale="en-GB"
      empty="No invoices yet. The first one appears when a customer pays."
    />
  );
}
