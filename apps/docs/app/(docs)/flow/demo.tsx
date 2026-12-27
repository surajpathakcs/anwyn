"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Flow, type FlowLine, type FlowStatus, type FlowStep } from "anwyn/flow";
import "anwyn/flow.css";

const firstSteps: FlowStep[] = [
  { id: "ask", title: "Request comes in", text: "From the help page" },
  { id: "check", title: "Check the order", text: "Paid, and under 30 days" },
  { id: "pay", title: "Pay it back", text: "To the same card" },
  { id: "person", title: "Ask a person", text: "Morag, or whoever is in" },
  { id: "tell", title: "Tell the guest", text: "By email" },
];
const firstLines: FlowLine[] = [
  { from: "ask", to: "check" },
  { from: "check", to: "pay", label: "Under £100" },
  { from: "check", to: "person", label: "Over" },
  { from: "pay", to: "tell" },
  { from: "person", to: "tell" },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function FlowDemo() {
  const [steps, setSteps] = useState(firstSteps);
  const [lines, setLines] = useState(firstLines);
  const [status, setStatus] = useState<Record<string, FlowStatus | undefined>>({});
  const [isRunning, setRunning] = useState(false);
  const count = useRef(0);
  const run = useRef(0);
  useEffect(() => () => void run.current++, []);

  /** Goes along the lines from every step nothing leads to, each once. */
  const start = async () => {
    const mine = ++run.current;
    const led = new Set(lines.map((line) => line.to));
    let now = steps.map((step) => step.id).filter((id) => !led.has(id));
    const seen = new Set<string>();
    const mark = (ids: string[], to: FlowStatus) =>
      setStatus((old) => ({ ...old, ...Object.fromEntries(ids.map((id) => [id, to])) }));
    setRunning(true);
    setStatus(Object.fromEntries(steps.map((step) => [step.id, "waiting"])));
    while (now.length) {
      mark(now, "running");
      now.forEach((id) => seen.add(id));
      await wait(1100);
      if (run.current !== mine) return;
      mark(now, "done");
      const from = now;
      now = [...new Set(lines.filter((line) => from.includes(line.from)).map((line) => line.to))].filter(
        (id) => !seen.has(id),
      );
    }
    setRunning(false);
  };

  return (
    <div className="mt-12 mb-8">
      <Flow
        label="What happens to a refund request"
        className="[--anwyn-flow-width:11rem] max-sm:[--anwyn-flow-height:33rem]"
        steps={steps.map((step) => ({ ...step, status: status[step.id] }))}
        lines={lines.map((line) => ({
          ...line,
          active: status[line.to] === "running" && status[line.from] === "done",
        }))}
        onMove={(id, place) => setSteps((old) => old.map((step) => (step.id === id ? { ...step, ...place } : step)))}
        onJoin={(from, to) => setLines((old) => [...old, { from, to }])}
        onRemoveLine={(gone) => setLines((old) => old.filter((line) => line.from !== gone.from || line.to !== gone.to))}
        onRemoveStep={(id) => {
          setSteps((old) => old.filter((step) => step.id !== id));
          setLines((old) => old.filter((line) => line.from !== id && line.to !== id));
        }}
      />
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={() => void start()} disabled={isRunning || !steps.length}>
          Run it
        </Button>
        <Button
          variant="soft"
          onClick={() => {
            count.current++;
            setSteps((old) => [
              ...old,
              { id: `new-${String(count.current)}`, title: `New step ${String(count.current)}` },
            ]);
          }}
        >
          Add a step
        </Button>
        <Button
          variant="soft"
          onClick={() => {
            run.current++;
            setRunning(false);
            setSteps(firstSteps);
            setLines(firstLines);
            setStatus({});
          }}
        >
          Start again
        </Button>
      </div>
    </div>
  );
}
