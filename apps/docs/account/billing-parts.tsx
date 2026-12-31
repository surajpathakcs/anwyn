"use client";

import type { ReactNode } from "react";
import { Alert } from "anwyn/alert";
import { Badge, type BadgeProps } from "anwyn/badge";
import { Button } from "anwyn/button";
import { Table, type TableColumn } from "anwyn/table";
import "anwyn/alert.css";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/table.css";
import { dayText, money, planOf } from "./plans";
import type { Billing, Invoice } from "./types";

const paid: Record<Invoice["status"], { name: string; tone: BadgeProps["tone"] }> = {
  paid: { name: "Paid", tone: "good" },
  due: { name: "Due", tone: "warn" },
  failed: { name: "Failed", tone: "bad" },
};

const columns: TableColumn<Invoice>[] = [
  { id: "day", header: "Date", cell: ({ day }) => dayText(day) },
  { id: "id", header: "Invoice" },
  { id: "status", header: "Status", cell: ({ status }) => <Badge tone={paid[status].tone}>{paid[status].name}</Badge> },
  { id: "amount", header: "Amount", align: "end", cell: ({ amount }) => money(amount) },
  {
    id: "url",
    header: "Receipt",
    align: "end",
    cell: ({ id, url }) => (
      <a
        href={url}
        aria-label={`Open invoice ${id}`}
        className="underline decoration-border underline-offset-4 transition-colors hover:decoration-current"
      >
        Open
      </a>
    ),
  },
];

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-7">
      <div className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h3 className="font-medium">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Invoices({ invoices }: { invoices: Invoice[] }) {
  return invoices.length > 0 ? (
    <section className="border-t border-border pt-7">
      <Table
        className="sm:-mx-2.5 sm:w-[calc(100%+1.25rem)]"
        caption="Invoices"
        columns={columns}
        rows={invoices}
        keyOf={({ id }) => id}
      />
    </section>
  ) : (
    <Section title="Invoices">
      <p className="text-muted-foreground">The first one comes with your first payment.</p>
    </Section>
  );
}

interface NoticesProps {
  billing: Billing;
  canChange: boolean;
  onCard: () => Promise<void>;
  onKeep: () => Promise<void>;
}
/** What needs saying first: a payment that failed, a plan that's ending, or both. */
export function Notices({ billing, canChange, onCard, onKeep }: NoticesProps) {
  const { status } = billing;
  const isEnding = status === "ending" || Boolean(billing.isEnding);
  return (
    <>
      {status === "past-due" ? (
        <Alert
          tone="bad"
          title="Your last payment didn’t go through"
          action={
            canChange ? (
              <Button variant="soft" onClick={onCard}>
                Update the card
              </Button>
            ) : undefined
          }
        >
          {isEnding ? (
            "Everything still works. A new card can settle it."
          ) : (
            <>
              Everything still works. If it isn&apos;t paid by {dayText(billing.until)}, the team can look at invoices
              but not change them. Nothing is deleted.
            </>
          )}
        </Alert>
      ) : null}
      {isEnding ? (
        <Alert
          tone="warn"
          title={`${planOf(billing.plan).name} ends on ${dayText(billing.until)}`}
          action={
            canChange ? (
              <Button variant="soft" onClick={onKeep}>
                Keep my plan
              </Button>
            ) : undefined
          }
        >
          {status === "past-due"
            ? "The payment you missed may still be tried until then. After that you won't be charged."
            : "Until then nothing changes, and you won't be charged again."}
        </Alert>
      ) : null}
    </>
  );
}
