import { useState, type ReactNode } from "react";
import { Trace, type TraceStep } from "../../dist/trace.js";

const from = new Date(Date.now() - 4000);
const now = (): Date => new Date();

const script: ((steps: TraceStep[]) => TraceStep[])[] = [
  () => [{ id: "week", title: "Looking at the week", state: "running", from }],
  ([a]) => [
    { ...a, state: "done", to: now() },
    { id: "ferry", title: "Reading the ferry times", state: "running", from: now(), text: "Uig to Tarbert" },
  ],
  ([a, b]) => [
    a,
    { ...b, state: "done", to: now() },
    { id: "book", title: "Book the Byre for two nights", state: "asking", input: { room: "Byre", nights: 2 } },
  ],
  ([a, b, c]) => [a, b, { ...c, state: "done", from: b.to, to: now() }],
];

/** Goes on by a press. The first answer to its question is lost, or never heard of. */
export function Stage({ width = 420, dir, silent }: { width?: number; dir?: string; silent?: boolean }): ReactNode {
  const [at, setAt] = useState(0);
  const [steps, setSteps] = useState<TraceStep[]>(() => script[0]([]));
  const [asked, setAsked] = useState(0);
  return (
    <div dir={dir} style={{ width, padding: 20 }}>
      <button
        type="button"
        onClick={() => {
          setSteps(script[at + 1](steps));
          setAt(at + 1);
        }}
      >
        Go on
      </button>
      <button
        type="button"
        onClick={() => setSteps(steps.map((s) => (s.id === "book" ? { ...s, input: { room: "Loft", nights: 9 } } : s)))}
      >
        Change it
      </button>
      <Trace
        steps={steps}
        onDecide={async () => {
          setAsked(asked + 1);
          await new Promise((resolve) => setTimeout(resolve, 50));
          if (silent) await new Promise(() => undefined);
          if (asked === 0) throw new Error("offline");
        }}
      />
      <p>What follows</p>
    </div>
  );
}
