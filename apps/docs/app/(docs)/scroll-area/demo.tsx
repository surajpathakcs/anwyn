"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "anwyn/scroll-area";
import "anwyn/scroll-area.css";

const guests = [
  ["Ailsa Munro", "Loft", "Tonight"],
  ["Tomás Rey", "Garden room", "Tonight"],
  ["Ingrid Solheim", "Seaward", "Tonight"],
  ["Callum Fraser", "The bothy", "Tomorrow"],
  ["Mei Tanaka", "Loft", "Saturday"],
  ["Rosa Lindqvist", "Garden room", "Saturday"],
  ["Hamish Reid", "Seaward", "Sunday"],
  ["Noor Haddad", "The bothy", "Monday"],
  ["Eilidh Grant", "Loft", "Tuesday"],
  ["Piet de Vries", "Garden room", "Tuesday"],
  ["Anja Keller", "Seaward", "Wednesday"],
  ["Owen Pryce", "The bothy", "Thursday"],
  ["Lucía Marín", "Loft", "Friday"],
  ["Fergus Baird", "Garden room", "Friday"],
];

const news = [
  "The late ferry is on time.",
  "Seaward: extra blankets, please.",
  "Bread is out of the oven.",
  "Wind from the west, getting up after dark.",
  "The bothy's stove is lit.",
  "Two for supper who don't eat fish.",
  "A seal on the slipway again.",
  "Loft: checked in, boots by the door.",
];
const clock = (minutes: number) => `${17 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

export function GuestsDemo() {
  return (
    <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-rule bg-rule sm:grid-cols-2">
      <section className="min-w-0 bg-background">
        <h2 className="px-6 pt-6 pb-3 font-medium">Guests</h2>
        <ScrollArea label="Guests" className="h-80">
          <ul className="px-6 pb-6">
            {guests.map(([name, room, day]) => (
              <li key={name} className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
                <span className="min-w-0">
                  {name}
                  <span className="block text-sm text-muted">{room}</span>
                </span>
                <span className="text-sm text-muted">{day}</span>
              </li>
            ))}
          </ul>
        </ScrollArea>
      </section>
      <Log />
    </div>
  );
}

function Log() {
  const [count, setCount] = useState(9);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    let timer = 0;
    const watch = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      // Only while it can be seen, and no longer than anyone would watch.
      if (entry.isIntersecting) timer = window.setInterval(() => setCount((n) => Math.min(n + 1, 120)), 2200);
    });
    if (root.current) watch.observe(root.current);
    return () => {
      watch.disconnect();
      clearInterval(timer);
    };
  }, []);
  return (
    <section ref={root} className="min-w-0 bg-background">
      <h2 className="px-6 pt-6 pb-3 font-medium">House log</h2>
      <ScrollArea label="House log" stickToEnd className="h-80">
        <ol className="grid gap-3 px-6 pb-6 text-[0.9375rem]">
          {Array.from({ length: count }, (_, i) => (
            <li key={i} className="flex gap-4">
              <span className="text-muted tabular-nums">{clock(i * 7)}</span>
              <span>{news[i % news.length]}</span>
            </li>
          ))}
        </ol>
      </ScrollArea>
    </section>
  );
}

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const tides = days.map((day, i) => ({
  day,
  low: clock(20 + i * 48),
  high: `${(3.9 + ((i * 7) % 5) * 0.2).toFixed(1)} m`,
}));

export function TidesDemo() {
  return (
    <ScrollArea axis="x" label="Tides this week" className="mt-6 max-w-md">
      <ul className="flex gap-3 pb-5">
        {tides.map(({ day, low, high }) => (
          <li key={day} className="w-32 flex-none rounded-2xl border border-rule p-4">
            <span className="font-medium">{day}</span>
            <span className="mt-6 block text-sm text-muted tabular-nums">Low {low}</span>
            <span className="block text-sm text-muted tabular-nums">High {high}</span>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
