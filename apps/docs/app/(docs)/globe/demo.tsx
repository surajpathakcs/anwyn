"use client";

import type { CSSProperties } from "react";

import { Globe, type GlobePlace } from "anwyn/globe";
import "anwyn/globe.css";

const from = (id: string, label: string, at: readonly [number, number], guests: string): GlobePlace => ({
  id,
  label,
  at,
  content: guests,
});

const places: readonly GlobePlace[] = [
  { id: "house", label: "The guest house", at: [57.28, -6.18], content: "Four rooms on the Isle of Skye" },
  from("boston", "Boston", [42.36, -71.06], "52 guests this year"),
  from("oslo", "Oslo", [59.91, 10.75], "44 guests this year"),
  from("lisbon", "Lisbon", [38.72, -9.14], "31 guests this year"),
  from("nairobi", "Nairobi", [-1.29, 36.82], "9 guests this year"),
  from("kathmandu", "Kathmandu", [27.72, 85.32], "12 guests this year"),
  from("kyoto", "Kyoto", [35.01, 135.77], "26 guests this year"),
  from("sydney", "Sydney", [-33.87, 151.21], "17 guests this year"),
];
const routes = places.slice(1).map(({ id }) => ({ from: id, to: "house" }));

export function GlobeDemo() {
  return <Globe className="mt-12" label="Where our guests come from" places={places} routes={routes} turn />;
}

export function PlainDemo() {
  return (
    <Globe
      className="mt-6"
      style={{ "--anwyn-globe-size": "20rem" } as CSSProperties}
      label="The world on the longest day in the north, at noon in London"
      sun={new Date("2026-06-21T12:00:00Z")}
    />
  );
}
