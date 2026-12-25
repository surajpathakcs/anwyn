"use client";

import { useState } from "react";
import { TimePicker } from "anwyn/time-picker";
import "anwyn/time-picker.css";

export function SupperDemo() {
  const [supper, setSupper] = useState("19:30");
  return (
    <figure className="mt-12 flex flex-col items-center gap-6 rounded-3xl border border-current/10 px-4 py-12">
      <TimePicker label="Supper at" value={supper} onValueChange={setSupper} min="18:00" max="21:00" step={15} />
      <TimePicker label="Breakfast from" defaultValue="08:30" min="07:00" max="10:30" locale="en-US" />
      <figcaption className="text-center text-sm opacity-60">
        {supper ? `The kitchen is told ${supper}.` : "No time yet. The kitchen waits."}
      </figcaption>
    </figure>
  );
}
