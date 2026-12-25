"use client";

import { useState } from "react";
import { Stat, StatGroup } from "anwyn/stat";
import "anwyn/stat.css";

const months = [
  { name: "March", taken: 7640, let: 0.71, off: 3, nights: [52, 61, 59, 76] },
  { name: "April", taken: 8960, let: 0.78, off: 3, nights: [61, 59, 76, 89] },
  { name: "May", taken: 12480, let: 0.82, off: 5, nights: [59, 76, 89, 124] },
  { name: "June", taken: 11910, let: 0.93, off: 2, nights: [76, 89, 124, 119] },
];

export function MonthDemo() {
  const [at, setAt] = useState(1);
  const now = months[at];
  const last = months[(at + months.length - 1) % months.length];
  return (
    <div className="mt-12 rounded-3xl bg-code p-4 sm:p-9">
      <StatGroup>
        <Stat
          label={`Taken in ${now.name}`}
          value={now.taken}
          was={last.taken}
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          better="up"
          line={now.nights}
        />
        <Stat
          label="Rooms let"
          value={now.let}
          was={last.let}
          format={{ style: "percent" }}
          better="up"
          note="Of nine rooms"
        />
        <Stat label="Cancellations" value={now.off} was={last.off} better="down" />
      </StatGroup>
      <button
        type="button"
        className="mt-5 min-h-11 rounded-full bg-foreground px-5 text-sm font-medium text-background"
        onClick={() => setAt((at + 1) % months.length)}
      >
        Next month
      </button>
    </div>
  );
}
