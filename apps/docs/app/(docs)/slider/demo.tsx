"use client";

import { useState } from "react";
import { RangeSlider, Slider } from "anwyn/slider";
import "anwyn/slider.css";

/** What each room on the books costs a night. */
const rooms = [72, 85, 88, 94, 96, 105, 110, 112, 118, 120, 124, 128, 135, 140, 145, 158, 165, 180, 210];
const spread = Array.from({ length: 20 }, (_, i) => {
  const from = 60 + i * 8;
  return rooms.filter((price) => price >= from && price < from + 8).length;
});
const pounds = (value: number): string => `£${value}`;

export function PriceDemo() {
  const [[low, high], setPrice] = useState<[number, number]>([90, 150]);
  const count = rooms.filter((price) => price >= low && price <= high).length;
  return (
    <div className="border-rule mx-auto my-8 max-w-sm rounded-2xl border p-6">
      <RangeSlider
        label="A night"
        min={60}
        max={220}
        step={5}
        minGap={10}
        format={pounds}
        histogram={spread}
        value={[low, high]}
        onValueChange={setPrice}
      />
      <p className="text-muted mt-3 tabular-nums" aria-live="polite">
        {count === 1 ? "1 room matches" : `${count} rooms match`}
      </p>
    </div>
  );
}

export function StoveDemo() {
  return (
    <div className="border-rule mx-auto my-8 max-w-sm rounded-2xl border p-6">
      <Slider
        label="The stove"
        min={10}
        max={26}
        step={0.5}
        defaultValue={18}
        format={(value) => `${value}°`}
        marks={[
          { value: 12, label: "Banked" },
          { value: 18, label: "Cosy" },
          { value: 23, label: "Roaring" },
        ]}
      />
    </div>
  );
}
