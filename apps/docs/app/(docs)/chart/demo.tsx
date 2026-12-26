"use client";

import { useState } from "react";
import { Chart } from "anwyn/chart";
import { Tabs } from "anwyn/tabs";
import "anwyn/chart.css";
import "anwyn/tabs.css";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const now = [18, 22, 34, 58, 86, 104, 118, 121, 92, 61, 27, 31];
const before = [12, 15, 26, 41, 67, 88, 102, 109, 71, 44, 19, 24];
const nights = months.map((month, n) => ({ month, now: now[n] ?? 0, before: before[n] ?? 0 }));

const total = (row: number[]) => row.reduce((sum, n) => sum + n, 0);

const guests = [
  { country: "UK", guests: 214 },
  { country: "Germany", guests: 96 },
  { country: "France", guests: 71 },
  { country: "USA", guests: 58 },
  { country: "Japan", guests: 23 },
];

export function ChartDemo() {
  const [kind, setKind] = useState<"area" | "line" | "bar">("area");
  return (
    <div className="mt-12 mb-8">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <p className="text-sm text-muted">Nights sold this year</p>
          <p className="mt-1 flex items-baseline gap-3 text-4xl font-medium tracking-tight tabular-nums">
            {total(now)}
            <span className="text-sm font-normal tracking-normal text-muted">
              {Math.round((total(now) / total(before) - 1) * 100)}% more than last year
            </span>
          </p>
        </div>
        <Tabs
          label="Kind of chart"
          value={kind}
          onValueChange={(id) => setKind(id as typeof kind)}
          tabs={[
            { id: "area", label: "Area" },
            { id: "line", label: "Line" },
            { id: "bar", label: "Bars" },
          ]}
        />
      </div>
      <Chart
        kind={kind}
        label="Nights sold by month"
        data={nights}
        x="month"
        height={260}
        series={[
          { id: "now", name: "This year" },
          { id: "before", name: "Last year" },
        ]}
      />
    </div>
  );
}

export function GuestsDemo() {
  return (
    <div className="my-8">
      <Chart
        kind="bar"
        label="Guests by country"
        data={guests}
        x="country"
        series={[{ id: "guests", name: "Guests" }]}
        height={180}
      />
    </div>
  );
}

export function MixedDemo() {
  return (
    <div className="my-8">
      <Chart
        kind="bar"
        label="Nights sold and nights hoped for, by month"
        data={nights.slice(3, 10).map((row) => ({ ...row, hoped: Math.round(row.before * 1.15) }))}
        x="month"
        series={[
          { id: "hoped", name: "Hoped for", kind: "line" },
          { id: "now", name: "Sold", colour: "var(--anwyn-chart-2)" },
        ]}
        height={200}
      />
    </div>
  );
}
