"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "anwyn/button";
import { DataTable, type DataTableColumn } from "anwyn/data-table";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/data-table.css";
import { AddCustomer } from "./add-customer";
import { base } from "./base";
import { CustomerPanel } from "./customer-panel";
import { getCustomers, planOf, plans, sendReminders, statuses, type Customer } from "./data";
import { day, locale, money, PageTitle, StatusBadge } from "./parts";

const columns: DataTableColumn<Customer>[] = [
  { id: "name", header: "Customer", width: 220 },
  { id: "contact", header: "Contact", width: 170 },
  {
    id: "plan",
    header: "Plan",
    width: 110,
    cell: (customer) => planOf(customer.plan).name,
    filter: "choice",
    options: plans.map(({ id, name }) => ({ value: id, label: name })),
  },
  {
    id: "status",
    header: "Status",
    width: 130,
    cell: (customer) => <StatusBadge status={customer.status} />,
    filter: "choice",
    options: statuses.map((value) => ({ value })),
  },
  { id: "monthly", header: "A month", width: 110, align: "end", cell: (customer) => money(customer.monthly) },
  { id: "since", header: "Since", width: 140, cell: (customer) => day(customer.since), filter: "date" },
];

/** `?add` in the address opens the form for a new one, so any page can link to it. */
export function Customers() {
  const router = useRouter();
  const adding = useSearchParams().has("add");
  const setAdding = (on: boolean) => router.replace(`${base}/customers${on ? "?add" : ""}`, { scroll: false });
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<Customer | null>(null);
  const changed = () => setVersion((n) => n + 1);

  return (
    <>
      <PageTitle aside={<Button onClick={() => setAdding(true)}>Add a customer</Button>}>Customers</PageTitle>
      <DataTable
        className="[--anwyn-data-table-paper:var(--background)]"
        caption="Customers"
        columns={columns}
        keyOf={(customer) => customer.id}
        load={getCustomers}
        version={version}
        search
        pageSize={12}
        locale={locale}
        onRowPress={setOpen}
        selectable
        actions={(ids, clear) => (
          <Button
            variant="soft"
            onClick={async () => {
              const count = await sendReminders(ids);
              toast.done(count === 1 ? "Reminder sent" : `${String(count)} reminders sent`);
              clear();
            }}
          >
            Send a reminder
          </Button>
        )}
      />
      <CustomerPanel customer={open} onClose={() => setOpen(null)} onChange={changed} />
      <AddCustomer
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={() => {
          setAdding(false);
          changed();
          toast.done("Customer added", { text: "They start with a trial." });
        }}
      />
    </>
  );
}
