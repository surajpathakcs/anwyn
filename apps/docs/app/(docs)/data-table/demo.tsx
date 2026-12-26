"use client";

import { useState, type ReactElement } from "react";
import { Badge } from "anwyn/badge";
import "anwyn/badge.css";
import { DataTable, type DataTableColumn, type DataTablePart, type DataTableQuery } from "anwyn/data-table";
import "anwyn/data-table.css";
import { makeStays, type Stay } from "./stays";

const day = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const columns: DataTableColumn<Stay>[] = [
  { id: "guest", header: "Guest", width: 170, filter: "text" },
  { id: "room", header: "Room", width: 105, filter: "choice" },
  {
    id: "status",
    header: "Status",
    width: 115,
    filter: "choice",
    cell: ({ status }) => (
      <Badge tone={status === "Paid" ? "good" : status === "Due" ? "warn" : "neutral"}>{status}</Badge>
    ),
  },
  {
    id: "arrives",
    header: "Arrives",
    width: 130,
    filter: "date",
    cell: ({ arrives }) => day.format(new Date(arrives)),
  },
  { id: "nights", header: "Nights", width: 95, align: "end", filter: "number" },
  {
    id: "total",
    header: "Total",
    width: 100,
    align: "end",
    filter: "number",
    cell: ({ total }) => money.format(total),
  },
];
const keyOf = (stay: Stay): string => stay.id;
const some = makeStays(240);

export function DataTableDemo(): ReactElement {
  const [stays, setStays] = useState(some);
  return (
    <DataTable
      caption="Bookings"
      columns={columns}
      rows={stays}
      keyOf={keyOf}
      search
      pageSize={10}
      selectable
      actions={(keys, clear) => (
        <button
          type="button"
          className="min-h-10 cursor-pointer rounded-full border border-rule px-4"
          onClick={() => {
            const chosen = new Set(keys);
            setStays(stays.map((stay) => (chosen.has(stay.id) ? { ...stay, status: "Paid" } : stay)));
            clear();
          }}
        >
          Mark as paid
        </button>
      )}
    />
  );
}

const MANY = 100_000;

/** Made when it's asked for: a hundred thousand rows are a second's work on a slow phone. */
export function ManyDemo(): ReactElement {
  const [stays, setStays] = useState<Stay[] | null>(null);
  if (stays) return <DataTable caption="All bookings" columns={columns} rows={stays} keyOf={keyOf} search />;
  return (
    <button
      type="button"
      className="min-h-11 cursor-pointer rounded-full border border-rule px-5 transition-colors hover:bg-code"
      onClick={() => setStays(makeStays(MANY))}
    >
      Fill a table with 100,000 rows
    </button>
  );
}

/** Stands in for a server: it takes a moment, and does the finding itself. */
async function load(query: DataTableQuery, signal: AbortSignal): Promise<DataTablePart<Stay>> {
  await new Promise((done) => setTimeout(done, 600));
  signal.throwIfAborted();
  const words = query.search.toLowerCase();
  const rooms = query.filters.room?.kind === "choice" ? query.filters.room.values : null;
  const found = some.filter(
    (stay) => stay.guest.toLowerCase().includes(words) && (!rooms || rooms.includes(stay.room)),
  );
  if (query.sort) {
    const { column, direction } = query.sort;
    const way = direction === "asc" ? 1 : -1;
    const of = (stay: Stay): string | number => stay[column as keyof Stay];
    found.sort((a, b) => (of(a) < of(b) ? -way : of(a) > of(b) ? way : 0));
  }
  return { rows: found.slice(query.offset, query.offset + query.limit), total: found.length };
}

const fromServer = columns.map((column) => ({
  ...column,
  filter: column.id === "room" ? ("choice" as const) : undefined,
  options: ["Loft", "Harbour", "Garden", "Byre", "Bothy"].map((value) => ({ value })),
}));

export function LoadDemo(): ReactElement {
  return <DataTable caption="Bookings" columns={fromServer} load={load} keyOf={keyOf} search pageSize={5} />;
}
