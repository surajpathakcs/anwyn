"use client";

import { useEffect, useState } from "react";
import { Progress, Steps } from "anwyn/progress";
import "anwyn/progress.css";

const button = "min-h-11 rounded-full px-5 text-sm font-medium disabled:opacity-40";
const solid = `${button} bg-foreground text-background`;
const soft = `${button} border border-rule`;

/** How long each photo takes on the island's connection, in milliseconds. */
const WAITS = [500, 1300, 350, 300, 1800, 600, 400, 2200, 500, 900, 300, 1100];

export function SendDemo() {
  const [sent, setSent] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const running = sent !== null && !failed && sent < WAITS.length;
  const done = sent === WAITS.length;

  useEffect(() => {
    if (!running) return;
    // The first wait is for the signal, when nobody knows how far along it is.
    const timer = setTimeout(() => setSent(sent + 1), sent === 0 ? 2200 : WAITS[sent]);
    return () => clearTimeout(timer);
  }, [running, sent]);

  const start = (): void => {
    setFailed(false);
    setSent(0);
  };
  return (
    <div className="mt-12 rounded-3xl bg-code p-7 sm:p-9">
      <Progress
        label="Sending photos home"
        value={sent === null ? 0 : sent === 0 ? undefined : (sent / WAITS.length) * 100}
        status={failed ? "failed" : done ? "done" : "busy"}
        note={
          failed
            ? "The signal dropped behind the hill."
            : done
              ? "All 12 are home."
              : sent === 0
                ? "Looking for a signal"
                : `${sent ?? 0} of 12 photos`
        }
      />
      <div className="mt-6 flex gap-2">
        <button type="button" className={solid} onClick={start} disabled={running}>
          {sent === null ? "Start" : "Again"}
        </button>
        <button type="button" className={soft} onClick={() => setFailed(true)} disabled={!running}>
          Fail
        </button>
      </div>
    </div>
  );
}

const steps = [
  { id: "dates", label: "Dates", detail: "3 nights in May" },
  { id: "room", label: "Room", detail: "The Loft" },
  { id: "you", label: "You", detail: "Name and email" },
  { id: "pay", label: "Deposit", detail: "£60" },
];

export function BookingDemo() {
  const [current, setCurrent] = useState(1);
  return (
    <div className="mt-6 rounded-3xl bg-code p-7 sm:p-9">
      <Steps steps={steps} current={current} onStepSelect={setCurrent} />
      <div className="mt-8 flex justify-between gap-2">
        <button type="button" className={soft} onClick={() => setCurrent(current - 1)} disabled={current === 0}>
          Back
        </button>
        <button
          type="button"
          className={solid}
          onClick={() => setCurrent(current + 1)}
          disabled={current === steps.length}
        >
          {current >= steps.length - 1 ? "Book" : "Next"}
        </button>
      </div>
    </div>
  );
}
