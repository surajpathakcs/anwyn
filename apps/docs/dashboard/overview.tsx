"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "anwyn/button";
import { Chart } from "anwyn/chart";
import { Pie } from "anwyn/pie";
import { Skeleton } from "anwyn/skeleton";
import { Stat, StatGroup } from "anwyn/stat";
import { Tabs } from "anwyn/tabs";
import "anwyn/chart.css";
import "anwyn/pie.css";
import "anwyn/skeleton.css";
import "anwyn/stat.css";
import "anwyn/tabs.css";
import { base } from "./base";
import { getOverview, sendReminders, type Overview as Data } from "./data";
import { Failed, locale, money, PageTitle, Panel, pounds } from "./parts";
import { useLoad } from "./use-load";

const none = { now: 0, was: 0, line: [0, 0] };
/** What the page is drawn with until the numbers arrive, so that nothing moves when they do. */
const blank: Data = {
  months: Array.from({ length: 12 }, (_, i) => ({ month: String(i), revenue: 1, hoped: 1 })),
  revenue: none,
  customers: none,
  joined: none,
  left: none,
  plans: [],
  due: [],
};

export function Overview() {
  const [months, setMonths] = useState("12");
  const { data, failed, again } = useLoad(getOverview, Number(months));
  const { revenue, customers, joined, left, ...rest } = data ?? blank;

  return (
    <>
      <PageTitle
        aside={
          <Tabs
            label="How far back"
            value={months}
            onValueChange={setMonths}
            tabs={[
              { id: "6", label: "6 months" },
              { id: "12", label: "12 months" },
            ]}
          />
        }
      >
        Overview
      </PageTitle>
      {failed ? (
        <Failed again={again} />
      ) : (
        <Skeleton loading={!data} label="Loading the numbers">
          <div className="grid gap-14">
            <StatGroup className="[--anwyn-stat-ground:var(--background)] [--anwyn-stat-least:9.5rem]">
              <Stat label="Revenue this month" value={revenue.now} was={revenue.was} format={pounds} locale={locale} />
              <Stat label="Paying customers" value={customers.now} was={customers.was} locale={locale} />
              <Stat label="Joined this month" value={joined.now} was={joined.was} locale={locale} />
              <Stat label="Left this month" value={left.now} was={left.was} better="down" locale={locale} />
            </StatGroup>

            <Panel title="Revenue" aside="A month, against the plan">
              <Chart
                kind="area"
                label="Revenue by month, and what was planned"
                data={rest.months}
                x="month"
                series={[
                  { id: "revenue", name: "Revenue", color: "var(--anwyn-brand, #5b7f2e)" },
                  { id: "hoped", name: "Planned", kind: "line", dashed: true },
                ]}
                format={pounds}
                locale={locale}
                height={260}
              />
            </Panel>

            <div className="grid gap-14 lg:grid-cols-2 lg:gap-16">
              <Panel title="Where it comes from">
                <Pie label="Revenue by plan" data={rest.plans} format={pounds} locale={locale} total="A month" />
              </Panel>
              <Panel
                title="Payments that failed"
                aside={
                  <Link href={`${base}/customers`} className="underline underline-offset-4">
                    All customers
                  </Link>
                }
              >
                {rest.due.length ? (
                  <ul className="divide-y divide-border border-y border-border">
                    {rest.due.map((customer) => (
                      <li key={customer.id} className="flex items-center justify-between gap-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate">{customer.name}</p>
                          <p className="text-sm text-muted-foreground tabular-nums">{money(customer.monthly)} due</p>
                        </div>
                        <Button
                          variant="soft"
                          onClick={() => sendReminders([customer.id])}
                          labels={{ busy: "Sending", done: "Sent", failed: "Not sent, try again" }}
                        >
                          Remind<span className="sr-only"> {customer.name}</span>
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">None. Everyone has paid.</p>
                )}
              </Panel>
            </div>
          </div>
        </Skeleton>
      )}
    </>
  );
}
