"use client";

import { useEffect, useState } from "react";
import { Edge } from "anwyn/edge";
import "anwyn/edge.css";

const steps = ["Reading eleven bookings", "Matching beds to guests", "Writing to the ferry", "Laying it out"];
const button = "min-h-11 rounded-full border border-edge px-5 text-sm aria-disabled:text-muted";
const card = "rounded-3xl border border-edge bg-background";

export function EdgeWork() {
  // -1 before it has begun; as many as there are steps when it's done.
  const [step, setStep] = useState(0);
  const busy = step >= 0 && step < steps.length;
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setStep(step + 1), 1700);
    return () => clearTimeout(timer);
  }, [busy, step]);

  return (
    <div className="mt-12 max-w-xl">
      <Edge when="busy">
        <section aria-busy={busy} aria-label="Plan for Saturday" className={`${card} p-6 sm:p-8`}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-medium tracking-[-0.02em]">Plan for Saturday</h2>
            <span className="text-sm text-muted">{busy ? "Working" : "Ready"}</span>
          </div>
          <ol className="mt-6 space-y-3">
            {steps.map((name, i) => (
              <li
                key={name}
                className={`flex items-center gap-3 transition-colors duration-500 ${i <= step ? "" : "text-muted/60"}`}
              >
                <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true">
                  {i < step ? (
                    <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  ) : (
                    <circle cx="8" cy="8" r="2" fill="currentColor" />
                  )}
                </svg>
                {name}
              </li>
            ))}
          </ol>
          <button type="button" aria-disabled={busy} onClick={() => !busy && setStep(0)} className={`${button} mt-7`}>
            Plan it again
          </button>
        </section>
      </Edge>
      <p role="status" className="sr-only">
        {busy ? "Working on the plan" : "The plan is ready"}
      </p>
    </div>
  );
}

const rooms = [
  { name: "Gull", says: "Faces the water" },
  { name: "Heather", says: "Under the roof" },
  { name: "Peat", says: "Has the stove" },
];

export function EdgeKinds() {
  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-2">
      {(
        [
          ["ember", "The stove is lit", "Two warm places wander and draw breath."],
          ["tide", "High water at 14.20", "Comes in from the foot, up both sides, and goes out again."],
        ] as const
      ).map(([kind, title, says]) => (
        <Edge key={kind} kind={kind}>
          <div className={`${card} h-full p-6`}>
            <code className="text-sm text-muted">{kind}</code>
            <p className="mt-8 text-lg">{title}</p>
            <p className="mt-1 text-sm text-muted">{says}</p>
          </div>
        </Edge>
      ))}
    </div>
  );
}

export function EdgeRooms() {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-3">
      {rooms.map(({ name, says }) => (
        <Edge key={name} kind="pointer">
          <button type="button" className={`${card} block min-h-28 w-full p-5 text-start`}>
            <span className="block text-lg">{name}</span>
            <span className="mt-1 block text-sm text-muted">{says}</span>
          </button>
        </Edge>
      ))}
    </div>
  );
}

const reply = "Yes, there's a bed for the dog, and a hook for the lead by the door.";

export function EdgeField() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(
      () => {
        const next = reply.slice(0, text.length + 3);
        setText(next);
        if (next === reply) setBusy(false);
      },
      text ? 70 : 700,
    );
    return () => clearTimeout(timer);
  }, [busy, text]);
  return (
    <div className="mt-6 flex max-w-xl flex-col gap-4 sm:flex-row sm:items-end">
      <label className="grow text-sm">
        Reply to Agnes
        <Edge when="busy" className="mt-2">
          <input
            value={text}
            readOnly={busy}
            aria-busy={busy}
            onChange={(event) => setText(event.target.value)}
            className="h-12 w-full rounded-xl border border-edge bg-background px-4 text-base"
          />
        </Edge>
      </label>
      <button
        type="button"
        aria-disabled={busy}
        onClick={() => {
          if (busy) return;
          setText("");
          setBusy(true);
        }}
        className={`${button} h-12 shrink-0`}
      >
        Write it for me
      </button>
    </div>
  );
}
