"use client";

import { useState } from "react";
import { Headline, type HeadlineBy, type HeadlineEffect } from "anwyn/headline";
import "anwyn/headline.css";

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="min-h-11 rounded-full px-4 text-muted aria-pressed:bg-code aria-pressed:text-foreground"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function HeadlineDemo() {
  const [effect, setEffect] = useState<HeadlineEffect>("rise");
  const [by, setBy] = useState<HeadlineBy>("line");
  const [round, setRound] = useState(0);

  return (
    <div className="mt-12">
      <Headline
        key={`${effect}-${by}-${round}`}
        as="p"
        effect={effect}
        by={by}
        className="text-5xl leading-[0.98] font-medium tracking-[-0.045em] sm:text-7xl"
      >
        A small house on Skye, where the <em>kettle</em> is always on and the sea is just past the gate.
      </Headline>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <Choice label="Effect" options={["rise", "blur", "ink"]} value={effect} onChange={setEffect} />
        <Choice label="Split" options={["line", "word", "letter"]} value={by} onChange={setBy} />
        <button
          type="button"
          onClick={() => setRound(round + 1)}
          className="min-h-11 rounded-full border border-edge px-5"
        >
          Play again
        </button>
      </div>
    </div>
  );
}

export function ParagraphDemo() {
  return (
    <Headline as="p" by="word" effect="blur" stagger={0.025} replay className="mt-6 text-2xl leading-9">
      There are four rooms, each with a window to the water. Breakfast is at eight, later if the ferry kept you up. Have
      a look at{" "}
      <a href="#props" className="underline underline-offset-4">
        what you can set
      </a>{" "}
      while the porridge is on.
    </Headline>
  );
}
