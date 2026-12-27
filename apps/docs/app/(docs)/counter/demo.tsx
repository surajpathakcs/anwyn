"use client";

import { useState } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Counter } from "anwyn/counter";
import "anwyn/counter.css";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

const peaks = [
  { id: "quiraing", label: "Quiraing", metres: 543 },
  { id: "preikestolen", label: "Preikestolen", metres: 604 },
  { id: "half-dome", label: "Half Dome", metres: 2694 },
  { id: "everest", label: "Everest", metres: 8849 },
] as const;

export function CounterDemo() {
  const [id, setId] = useState<string>("everest");
  const peak = peaks.find((p) => p.id === id) ?? peaks[0];
  return (
    <div className="mt-12 flex min-h-96 flex-col items-center justify-center gap-10 rounded-3xl bg-code px-4 py-16">
      <p className="text-center">
        <Counter
          value={peak.metres}
          from={0}
          className="text-[clamp(5rem,20vw,11rem)] font-medium leading-none tracking-[-0.03em]"
        />
        <span className="mt-3 block text-muted">metres above the sea</span>
      </p>
      <Tabs
        label="Peak"
        value={id}
        onValueChange={setId}
        tabs={peaks.map(({ id: key, label }) => ({ id: key, label }))}
      />
    </div>
  );
}

const rates = [
  { locale: "en-GB", currency: "GBP", per: 118 },
  { locale: "de-DE", currency: "EUR", per: 139.5 },
  { locale: "ne-NP", currency: "NPR", per: 21450 },
] as const;

/** One price in three languages, all rolling together. */
export function PriceDemo() {
  const [nights, setNights] = useState(3);
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-code p-7">
      <div className="flex items-center gap-3">
        <Button variant="soft" aria-label="One night less" disabled={nights < 2} onClick={() => setNights(nights - 1)}>
          −
        </Button>
        <span className="min-w-24 text-center">
          <Counter value={nights} /> {nights === 1 ? "night" : "nights"}
        </span>
        <Button variant="soft" aria-label="One night more" disabled={nights > 29} onClick={() => setNights(nights + 1)}>
          +
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-2 text-2xl font-medium tracking-tight">
        {rates.map(({ locale, currency, per }) => (
          <Counter key={currency} value={per * nights} locale={locale} format={{ style: "currency", currency }} />
        ))}
      </div>
    </div>
  );
}
