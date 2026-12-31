"use client";

import { useState } from "react";
import { Button } from "anwyn/button";
import { Counter } from "anwyn/counter";
import { Tabs } from "anwyn/tabs";
import "anwyn/button.css";
import "anwyn/counter.css";
import "anwyn/tabs.css";

// Prices are for a month. `yearly` is what a month costs when the year is paid at once.
export interface PricingPlan {
  name: string;
  for: string;
  monthly: number;
  yearly: number;
  gets: string[];
  ask: string;
  /** The one most people should take. */
  main?: boolean;
}
const ours: readonly PricingPlan[] = [
  {
    name: "Alone",
    for: "For one person finding their feet.",
    monthly: 0,
    yearly: 0,
    gets: ["5 invoices a month", "Reminders you send yourself", "Bank and card payments"],
    ask: "Start for free",
  },
  {
    name: "Studio",
    for: "For a small team with regular clients.",
    monthly: 18,
    yearly: 15,
    gets: ["Unlimited invoices", "Reminders sent for you", "How long each client takes", "Up to 5 people"],
    ask: "Try it for 30 days",
    main: true,
  },
  {
    name: "Company",
    for: "For when there’s a finance department.",
    monthly: 54,
    yearly: 45,
    gets: ["Everything in Studio", "Approvals and roles", "Your own accounts package", "Unlimited people"],
    ask: "Try it for 30 days",
  },
];

export interface PricingProps {
  plans?: readonly PricingPlan[];
  /** Where the buttons lead. */
  start?: string;
  /** `yearly` is what the whole year costs, and the page says so. */
  yearIsWhole?: boolean;
}

/** Three plans side by side. Prices roll when you switch between months and years. */
export function Pricing({ plans = ours, start = "#start", yearIsWhole = false }: PricingProps) {
  const [paid, setPaid] = useState("yearly");
  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <h2 className="max-w-xl text-4xl leading-[1.02] font-medium tracking-[-0.04em] text-balance sm:text-6xl">
            Costs less than one late invoice
          </h2>
          <Tabs
            label="How to pay"
            value={paid}
            onValueChange={setPaid}
            tabs={[
              { id: "monthly", label: "Monthly" },
              { id: "yearly", label: "Yearly, 2 months free" },
            ]}
          />
        </div>
        <ul className="mt-14 grid gap-3 sm:mt-20 lg:grid-cols-3">
          {plans.map(({ name, for: who, monthly, yearly, gets, ask, main }) => (
            <li
              key={name}
              className={`flex flex-col rounded-3xl p-7 sm:p-9 ${main ? "bg-foreground/6" : "border border-border"}`}
            >
              <h3 className="text-xl font-medium tracking-[-0.015em]">{name}</h3>
              <p className="mt-1.5 text-muted-foreground">{who}</p>
              <p className="mt-10 flex items-baseline gap-2">
                <Counter
                  value={paid === "yearly" ? yearly : monthly}
                  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
                  className="text-6xl font-medium tracking-[-0.08em]"
                />
                <span className="text-muted-foreground">{yearIsWhole && paid === "yearly" ? "a year" : "a month"}</span>
              </p>
              <ul className="mt-10 mb-12 space-y-3.5">
                {gets.map((what) => (
                  <li key={what} className="flex gap-3">
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-1 size-4 shrink-0">
                      <path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                    {what}
                  </li>
                ))}
              </ul>
              <Button href={start} variant={main ? "solid" : "soft"} className="mt-auto w-full">
                {ask}
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
