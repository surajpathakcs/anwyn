import { useState, type ReactElement } from "react";
import { Flow, type FlowLine, type FlowStep } from "../../dist/flow.js";

const names = ["Ask", "Check", "Pay", "Refuse", "Tell"];

export function Stage({ direction, many = 0 }: { direction?: "right" | "down"; many?: number }): ReactElement {
  const [steps, setSteps] = useState<FlowStep[]>(() =>
    many
      ? Array.from({ length: many }, (_, i) => ({ id: String(i), title: `Step ${String(i)}` }))
      : names.map((title) => ({ id: title, title })),
  );
  const [lines, setLines] = useState<FlowLine[]>(() =>
    many
      ? Array.from({ length: many - 1 }, (_, i) => ({ from: String(i >> 1), to: String(i + 1) }))
      : [
          { from: "Ask", to: "Check" },
          { from: "Check", to: "Pay", label: "Yes" },
          { from: "Check", to: "Refuse", label: "No" },
          { from: "Pay", to: "Tell" },
        ],
  );
  return (
    <div>
      <Flow
        label="Refund"
        direction={direction}
        steps={steps}
        lines={lines}
        onMove={(id, place) => setSteps((old) => old.map((step) => (step.id === id ? { ...step, ...place } : step)))}
        onJoin={(from, to) => setLines((old) => [...old, { from, to }])}
        onRemoveStep={(id) => {
          setSteps((old) => old.filter((step) => step.id !== id));
          setLines((old) => old.filter((line) => line.from !== id && line.to !== id));
        }}
        onRemoveLine={(line) => setLines((old) => old.filter((each) => each !== line))}
      />
      <output>{lines.map(({ from, to }) => `${from}>${to}`).join(" ")}</output>
    </div>
  );
}
