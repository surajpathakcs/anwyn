"use client";

import type { ReactNode } from "react";
import { Badge, type BadgeProps } from "anwyn/badge";
import { Button } from "anwyn/button";
import { Empty } from "anwyn/empty";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/empty.css";
import type { Status } from "./data";

/** Money and days are written the same way everywhere. */
export const locale = "en-GB";
export const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
export const money = (value: number) => new Intl.NumberFormat(locale, pounds).format(value);
export const day = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export function PageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-8 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <h1 className="text-2xl font-medium tracking-tight">{children}</h1>
      {aside}
    </div>
  );
}

export function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-medium">{title}</h2>
        {aside ? <p className="text-sm text-muted-foreground">{aside}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** For a page that couldn't be fetched. */
export function Failed({ again }: { again: () => void }) {
  return (
    <Empty
      className="my-16"
      live
      picture={null}
      title="This didn't load"
      text="Nothing is lost. It may be your connection, or us."
      action={<Button onClick={again}>Try again</Button>}
    />
  );
}

const tones: Record<Status, BadgeProps["tone"]> = {
  Active: "good",
  Trial: "info",
  "Past due": "bad",
  Paused: "neutral",
};
export const StatusBadge = ({ status }: { status: Status }) => <Badge tone={tones[status]}>{status}</Badge>;
