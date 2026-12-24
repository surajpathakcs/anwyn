"use client";

import { useState } from "react";
import { Activity, type ActivityDay } from "anwyn/activity";
import "anwyn/activity.css";

// Not a real diary: made by a fixed rule from each date, so the page is the same every time.
// More in summer, none on Mondays.
const days: ActivityDay[] = Array.from({ length: 365 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 0, 1 + i));
  const summer = Math.max(0, Math.sin(((i - 80) / 365) * 2 * Math.PI));
  const chance = (i * 37 + 11) % 17;
  const count = date.getUTCDay() === 1 || chance > 8 + summer * 7 ? 0 : 1 + Math.floor((chance % 3) + summer * 2);
  return { date: date.toISOString().slice(0, 10), count };
});

const dates = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const describe = ({ date, count }: ActivityDay): string =>
  `${count || "No"} ${count === 1 ? "walk" : "walks"} on ${dates.format(new Date(date))}`;

export function ActivityDemo() {
  const [chosen, setChosen] = useState<ActivityDay | null>(null);
  return (
    // A little wider than the words, so that the whole year is seen at once.
    <div className="mt-12 lg:mx-[calc((100%-52rem)/2)]">
      <Activity
        label="Walks from the back door, 2026"
        days={days}
        locale="en-GB"
        describe={describe}
        onSelect={setChosen}
      />
      <p className="mt-4 text-center text-sm text-muted" aria-live="polite">
        {chosen ? describe(chosen) : "Press a day."}
      </p>
    </div>
  );
}
