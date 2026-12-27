"use client";

import Image from "next/image";
import { useState } from "react";
import { Sortable } from "anwyn/sortable";
import "anwyn/sortable.css";
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

const trip = [
  { id: "p1018", name: "Skye", country: "Scotland", days: 4 },
  { id: "p1015", name: "Lysefjord", country: "Norway", days: 2 },
  { id: "p29", name: "Khumbu", country: "Nepal", days: 14 },
  { id: "p1043", name: "Yosemite", country: "California", days: 5 },
  { id: "p1050", name: "Davenport", country: "California", days: 1 },
];
type Stop = (typeof trip)[number];

const sorts: Record<string, (a: Stop, b: Stop) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  days: (a, b) => b.days - a.days,
};

export function SortableDemo() {
  const [stops, setStops] = useState(trip);
  const [by, setBy] = useState("mine");

  const sort = (key: string): void => {
    setBy(key);
    if (key in sorts) setStops([...stops].sort(sorts[key]));
  };

  return (
    <div className="mt-12 rounded-3xl bg-code px-4 pb-4 pt-8 sm:px-10 sm:pt-10">
      <div className="mx-auto max-w-lg">
        <Tabs
          label="Order"
          value={by}
          onValueChange={sort}
          className="mb-6 [&_[role=tablist]]:mx-auto"
          tabs={[
            { id: "mine", label: "My order" },
            { id: "name", label: "Name" },
            { id: "days", label: "Longest" },
          ]}
        />
        <Sortable
          label="Places to visit"
          items={stops}
          onItemsChange={(next) => {
            setStops(next);
            setBy("mine");
          }}
          keyOf={(stop) => stop.id}
          nameOf={(stop) => stop.name}
          removable
          empty={
            <div className="grid justify-items-center gap-1 rounded-[1.1rem] border border-dashed border-muted/40 px-6 py-10 text-center">
              <p className="font-medium tracking-tight">Nowhere to go</p>
              <p className="text-sm text-muted">Every place is off the list.</p>
              <button
                type="button"
                onClick={() => setStops(trip)}
                className="mt-4 min-h-11 rounded-full bg-foreground px-5 text-sm font-medium text-background"
              >
                Start again
              </button>
            </div>
          }
        >
          {(stop) => (
            <div className="flex items-center gap-4 py-2.5">
              <Image
                src={`/samples/${stop.id}.jpg`}
                alt=""
                width={112}
                height={112}
                draggable={false}
                className="size-14 rounded-xl object-cover"
              />
              <p className="min-w-0 flex-1 leading-snug">
                <span className="block font-medium tracking-tight">{stop.name}</span>
                <span className="block text-sm text-muted">{stop.country}</span>
              </p>
              <p className="text-sm tabular-nums text-muted">{stop.days === 1 ? "1 day" : `${stop.days} days`}</p>
            </div>
          )}
        </Sortable>
      </div>
    </div>
  );
}
