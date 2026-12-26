"use client";

import { useState } from "react";
import { Pie, type PieProps } from "anwyn/pie";
import { Tabs } from "anwyn/tabs";
import "anwyn/pie.css";
import "anwyn/tabs.css";

const names: [id: string, name: string, summer: number, winter: number][] = [
  ["uk", "United Kingdom", 214, 131],
  ["de", "Germany", 96, 18],
  ["fr", "France", 71, 12],
  ["us", "United States", 58, 9],
  ["nl", "Netherlands", 34, 21],
  ["jp", "Japan", 23, 4],
  ["no", "Norway", 11, 16],
  ["is", "Iceland", 6, 9],
];
const seasons = {
  summer: names.map(([id, name, value]) => ({ id, name, value })),
  winter: names.map(([id, name, , value]) => ({ id, name, value })),
};

export function PieDemo() {
  const [kind, setKind] = useState<NonNullable<PieProps["kind"]>>("donut");
  const [season, setSeason] = useState<keyof typeof seasons>("summer");
  return (
    <div className="mt-12 mb-8 min-h-[25rem]">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <Tabs
          label="Season"
          value={season}
          onValueChange={(id) => setSeason(id as typeof season)}
          tabs={[
            { id: "summer", label: "Summer" },
            { id: "winter", label: "Winter" },
          ]}
        />
        <Tabs
          label="Shape"
          value={kind}
          onValueChange={(id) => setKind(id as typeof kind)}
          tabs={[
            { id: "donut", label: "Ring" },
            { id: "pie", label: "Pie" },
            { id: "bar", label: "Bar" },
          ]}
        />
      </div>
      <Pie label="Guests by country" kind={kind} data={seasons[season]} total="Guests" />
    </div>
  );
}
