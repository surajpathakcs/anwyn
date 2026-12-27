"use client";

import { useState } from "react";
import { Badge } from "anwyn/badge";
import "anwyn/badge.css";

const button = "min-h-11 rounded-full px-5 text-sm font-medium";
const solid = `${button} bg-foreground text-background`;
const soft = `${button} border border-rule`;

const course = [
  { says: "Asked for", tone: "neutral", then: "Hold the room" },
  { says: "Held until Friday", tone: "warn", then: "Take the deposit" },
  { says: "Confirmed", tone: "good", then: "They've come" },
  { says: "Here now", tone: "info", then: "They've gone" },
  { says: "Gone home", tone: "neutral", then: "Start again" },
] as const;

export function BookingDemo() {
  const [at, setAt] = useState(0);
  const [notes, setNotes] = useState(2);
  const now = course[at];
  return (
    <div className="mt-12 rounded-3xl bg-code p-7 sm:p-9">
      <p className="text-3xl font-medium tracking-tight sm:text-4xl">
        The Heather room{" "}
        <Badge tone={now.tone} dot pulse={now.tone === "info"} announce>
          {now.says}
        </Badge>
      </p>
      <p className="mt-3 text-muted">
        Ada Lovelace, three nights from the 4th of May. <Badge count={notes}>Notes</Badge> from her so far, all about
        the piano.
      </p>
      <div className="mt-7 flex flex-wrap gap-2">
        <button type="button" className={solid} onClick={() => setAt((at + 1) % course.length)}>
          {now.then}
        </button>
        <button type="button" className={soft} onClick={() => setNotes(notes + 1)}>
          Another note
        </button>
        <button type="button" className={soft} onClick={() => setNotes(Math.max(0, notes - 1))}>
          One fewer
        </button>
      </div>
    </div>
  );
}

export function LooksDemo() {
  return (
    <div className="mt-6 grid justify-start gap-4 rounded-3xl bg-code p-7 sm:p-9">
      {(["soft", "solid", "outline"] as const).map((look) => (
        <div key={look} className="flex flex-wrap gap-2">
          <Badge variant={look}>Draft</Badge>
          <Badge variant={look} tone="good" dot>
            Paid
          </Badge>
          <Badge variant={look} tone="warn">
            Due
          </Badge>
          <Badge variant={look} tone="bad" count={3} />
          <Badge variant={look} tone="info" pulse>
            Live
          </Badge>
        </div>
      ))}
    </div>
  );
}

const wishes = ["Sea view", "Ground floor", "Dogs welcome", "Bath", "Own kitchen", "Late breakfast"];

export function ChipsDemo() {
  const [chosen, setChosen] = useState(wishes);
  return (
    <div className="mt-6 rounded-3xl bg-code p-7 sm:p-9">
      <ul className="flex min-h-8 flex-wrap content-start gap-2">
        {chosen.map((wish) => (
          <li key={wish} className="flex">
            <Badge className="text-sm" onRemove={() => setChosen((now) => now.filter((other) => other !== wish))}>
              {wish}
            </Badge>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={`${soft} mt-6 disabled:opacity-40`}
        disabled={chosen.length === wishes.length}
        onClick={() => setChosen(wishes)}
      >
        All of them again
      </button>
    </div>
  );
}
