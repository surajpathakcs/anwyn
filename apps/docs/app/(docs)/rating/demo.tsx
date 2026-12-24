"use client";

import { useState } from "react";
import { Rating } from "anwyn/rating";
import "anwyn/rating.css";

const words = ["Poor", "Fair", "Good", "Lovely", "Wonderful"];

export function StayDemo() {
  const [given, setGiven] = useState<number | null>(null);
  // Forty-one guests before you.
  const mean = given === null ? 4.3 : (4.3 * 41 + given) / 42;
  const count = given === null ? 41 : 42;
  return (
    <div className="mt-12 grid gap-10 rounded-3xl border border-rule p-6 sm:grid-cols-[1fr_auto] sm:items-end sm:p-9">
      <Rating
        label="How was your stay?"
        words={words}
        value={given}
        onValueChange={setGiven}
        className="text-lg"
        style={{ "--anwyn-rating-size": "2em" } as React.CSSProperties}
      />
      <div className="sm:text-right">
        <p className="text-4xl font-medium tracking-[-0.04em] tabular-nums">{mean.toFixed(1)}</p>
        <Rating readOnly label="Harbour House" value={mean} className="mt-1" />
        <p className="mt-1 text-sm text-muted">{count} guests</p>
      </div>
    </div>
  );
}

const leaf = (
  <svg viewBox="0 0 24 24">
    <path d="M12 21.2C5.6 17.4 4.6 9.2 12 2.8c7.4 6.4 6.4 14.6 0 18.4Z" />
  </svg>
);

export function HalfDemo() {
  return (
    <div className="mt-6 flex flex-wrap gap-x-16 gap-y-8">
      <Rating label="Breakfast" half defaultValue={3.5} />
      <Rating
        label="The walk to the Quiraing"
        mark={leaf}
        defaultValue={2}
        style={{ "--anwyn-rating-fill": "#5f8a6a" } as React.CSSProperties}
      />
    </div>
  );
}
