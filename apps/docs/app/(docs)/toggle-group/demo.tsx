"use client";

import { useState } from "react";
import { Toggle, ToggleGroup } from "anwyn/toggle-group";
import "anwyn/toggle-group.css";

const spans = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];
const arrivals: Record<string, string> = {
  day: "Two guests today, both on the late ferry.",
  week: "Eleven guests this week. Friday is full.",
  month: "Thirty-four guests this month, and one dog.",
};

const Icon = ({ d }: { d: string }) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const styles = [
  { value: "bold", name: "Bold", label: <Icon d="M6 4h4.6a3 3 0 0 1 0 6H6zm0 6h5.4a3 3 0 0 1 0 6H6z" /> },
  { value: "italic", name: "Italic", label: <Icon d="M8.5 4H14M6 16h5.5M11.5 4l-3 12" /> },
  { value: "underline", name: "Underline", label: <Icon d="M6 3.5v5a4 4 0 0 0 8 0v-5M5 16.5h10" /> },
];

export function ToggleDemo() {
  const [span, setSpan] = useState("week");
  const [on, setOn] = useState<string[]>(["bold", "italic"]);
  return (
    <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-rule bg-rule sm:grid-cols-2">
      <div className="flex flex-col items-start justify-between gap-10 bg-background p-6 sm:p-9">
        <ToggleGroup label="Arrivals by" options={spans} value={span} onValueChange={setSpan} />
        <p className="min-h-14 text-lg leading-7 text-balance" aria-live="polite">
          {arrivals[span]}
        </p>
      </div>
      <div className="flex flex-col items-start justify-between gap-10 bg-background p-6 sm:p-9">
        <ToggleGroup multiple label="Style" options={styles} value={on} onValueChange={setOn} />
        <p
          className="min-h-14 text-lg leading-7 text-balance underline-offset-4"
          style={{
            fontWeight: on.includes("bold") ? 650 : 400,
            fontStyle: on.includes("italic") ? "italic" : "normal",
            textDecorationLine: on.includes("underline") ? "underline" : "none",
          }}
        >
          Supper is at seven. Boots stay by the door.
        </p>
      </div>
    </div>
  );
}

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October"];

export function MonthsDemo() {
  return (
    <div className="mt-6 max-w-md">
      <ToggleGroup
        fill
        label="Month"
        defaultValue="June"
        options={months.map((month) => ({ value: month, label: month }))}
      />
    </div>
  );
}

const boards = [
  { value: "breakfast", label: "Breakfast" },
  { value: "half", label: "Half board" },
  { value: "full", label: "Full board" },
];

export function BoardDemo() {
  return (
    <div className="mt-6">
      <ToggleGroup
        name="board"
        label="Board"
        hint="Breakfast is always included."
        defaultValue="half"
        options={boards}
      />
    </div>
  );
}

export function QuietDemo() {
  return (
    <div className="mt-6">
      <Toggle defaultPressed>Quiet hours</Toggle>
    </div>
  );
}
