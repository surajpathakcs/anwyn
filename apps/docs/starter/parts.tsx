"use client";

import type { ReactNode } from "react";
import { Badge, type BadgeProps } from "anwyn/badge";
import { Button } from "anwyn/button";
import { Empty } from "anwyn/empty";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/empty.css";
import type { InvoiceStatus } from "./types";

export function PageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-8 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <h1 className="text-3xl font-medium tracking-[-0.035em]">{children}</h1>
      {aside}
    </div>
  );
}

export function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-6">
        <h2 className="text-lg font-medium tracking-[-0.015em]">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** For what couldn't be fetched. */
export function Failed({ again }: { again: () => void }) {
  return (
    <Empty
      className="my-16"
      live
      picture={null}
      title="This didn’t load"
      text="Nothing is lost. It may be your connection, or us."
      action={<Button onClick={again}>Try again</Button>}
    />
  );
}

export const statusNames: Record<InvoiceStatus, string> = { draft: "Draft", sent: "Sent", late: "Late", paid: "Paid" };
const tones: Record<InvoiceStatus, BadgeProps["tone"]> = { draft: "neutral", sent: "info", late: "bad", paid: "good" };
export const StatusBadge = ({ status }: { status: InvoiceStatus }) => (
  <Badge tone={tones[status]}>{statusNames[status]}</Badge>
);

export const quietLink = "underline decoration-border underline-offset-4 transition-colors hover:decoration-current";
