"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "anwyn/button";
import { DataTable, type DataTableColumn, type DataTableQuery } from "anwyn/data-table";
import { Empty } from "anwyn/empty";
import "anwyn/button.css";
import "anwyn/data-table.css";
import "anwyn/empty.css";
import { useAccount } from "@/account/session";
import { dayText, locale, money } from "./amounts";
import { invoices as page } from "./base";
import { getInvoices } from "./data";
import { InvoicePanel } from "./invoice-panel";
import { PageTitle, StatusBadge, statusNames } from "./parts";
import { ReminderWords } from "./reminder-words";
import { statuses, type Invoice } from "./types";
import { useRemind } from "./use-remind";

const columns: DataTableColumn<Invoice>[] = [
  { id: "client", header: "Client", width: 210 },
  { id: "number", header: "Number", width: 110 },
  {
    id: "status",
    header: "Status",
    width: 120,
    cell: ({ status }) => <StatusBadge status={status} />,
    filter: "choice",
    options: statuses.map((value) => ({ value, label: statusNames[value] })),
  },
  { id: "total", header: "Amount", width: 120, align: "end", cell: ({ total }) => money(total) },
  { id: "due", header: "Due", width: 140, cell: ({ due }) => (due ? dayText(due) : "–"), filter: "date" },
  {
    id: "reminded",
    header: "Reminded",
    width: 140,
    sortable: false,
    cell: ({ reminded }) => (reminded ? dayText(reminded) : "–"),
  },
];

/**
 * Every invoice. The address says what is open, so any page can link to it: `?open=` and an id for one of them,
 * `?status=late` for some, and `?reminder` for what the reminder says.
 */
export function Invoices() {
  const asked = useSearchParams();
  const status = asked.get("status");
  const { ask } = useAccount();
  const [version, setVersion] = useState(0);
  const changed = useCallback(() => setVersion((n) => n + 1), []);
  const remind = useRemind(changed);
  const load = useCallback(
    async (query: DataTableQuery, signal: AbortSignal) => {
      const answer = await ask(() => getInvoices(query, signal));
      if (!answer.ok) throw new Error(answer.message ?? "The invoices didn’t load");
      return answer.data;
    },
    [ask],
  );
  const show = (what: string): void => {
    const next = new URLSearchParams(status ? { status } : {});
    if (what) next.set(what.split("=")[0], what.split("=")[1] ?? "");
    // Next.js hears of this too, and there is nothing to fetch, so it opens and closes at once.
    window.history.replaceState(null, "", next.size > 0 ? `${page}?${next.toString()}` : page);
  };
  /** A link in what is open also closes it, as it leaves for another page. Then the address isn't ours to change. */
  const close = (): void => {
    if (window.location.pathname === page) show("");
  };

  return (
    <>
      <PageTitle
        aside={
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" onClick={() => show("reminder")}>
              Reminder words
            </Button>
            <Button as={Link} href={`${page}/new`}>
              New invoice
            </Button>
          </div>
        }
      >
        Invoices
      </PageTitle>
      <DataTable
        // Another link to some of them starts the table again.
        key={status}
        className="[--anwyn-data-table-paper:var(--background)]"
        caption="Invoices"
        columns={columns}
        keyOf={({ id }) => id}
        load={load}
        version={version}
        defaultView={status ? { filters: { status: { kind: "choice", values: [status] } } } : undefined}
        search
        pageSize={12}
        locale={locale}
        onRowPress={({ id }) => show(`open=${id}`)}
        empty={
          <Empty
            className="py-10"
            title="No invoices yet"
            text="Write the first one, and it goes out in a minute."
            action={
              <Button as={Link} href={`${page}/new`}>
                Write an invoice
              </Button>
            }
          />
        }
        selectable
        actions={(ids, clear) => (
          <Button
            variant="soft"
            onClick={async () => {
              await remind(ids);
              clear();
            }}
          >
            Send a reminder
          </Button>
        )}
      />
      <InvoicePanel id={asked.get("open")} onClose={close} onChange={changed} />
      <ReminderWords open={asked.has("reminder")} onClose={close} />
    </>
  );
}
