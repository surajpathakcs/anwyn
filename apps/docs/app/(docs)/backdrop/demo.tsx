"use client";

import { useState } from "react";
import { Backdrop, type BackdropKind } from "anwyn/backdrop";
import "anwyn/backdrop.css";

const KINDS: { kind: BackdropKind; name: string; heading: string; line: string }[] = [
  { kind: "leaves", name: "Leaves", heading: "Stay a little longer", line: "Breakfast is whenever you come down." },
  { kind: "dawn", name: "Dawn", heading: "Up before the bay", line: "Coffee is on the step from six." },
  { kind: "mist", name: "Mist", heading: "The hills can wait", line: "On days like this we light the fire at noon." },
  { kind: "water", name: "Water", heading: "Cold, clear, close", line: "Forty steps from the back door to the sea." },
  { kind: "paper", name: "Paper", heading: "Write to someone", line: "There are cards and stamps in every room." },
  { kind: "stars", name: "Stars", heading: "No street lights here", line: "Ask us for blankets, and look up." },
];

export function BackdropDemo() {
  const [at, setAt] = useState(0);
  const [moving, setMoving] = useState(true);
  const { kind, heading, line } = KINDS[at];
  return (
    <div className="mt-12">
      <Backdrop
        kind={kind}
        pace={moving ? 1 : 0}
        className="grid min-h-[28rem] place-items-center rounded-2xl p-6 text-center"
      >
        <h2 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">{heading}</h2>
        <p className="mt-3">{line}</p>
        <button
          type="button"
          className="mt-7 min-h-11 rounded-full bg-(--anwyn-backdrop-ink) px-6 text-(--anwyn-backdrop-1) outline-offset-2 focus-visible:outline-2"
        >
          See the rooms
        </button>
      </Backdrop>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-1">
        <fieldset className="contents">
          <legend className="sr-only">Kind</legend>
          {KINDS.map(({ name }, i) => (
            <label
              key={name}
              className="flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm text-muted has-checked:bg-code has-checked:text-foreground has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name="backdrop-kind"
                className="sr-only"
                checked={i === at}
                onChange={() => setAt(i)}
              />
              {name}
            </label>
          ))}
        </fieldset>
        <button
          type="button"
          aria-pressed={!moving}
          className="min-h-11 rounded-full px-4 text-sm text-muted underline underline-offset-4 aria-pressed:text-foreground"
          onClick={() => setMoving(!moving)}
        >
          Hold still
        </button>
      </div>
    </div>
  );
}
