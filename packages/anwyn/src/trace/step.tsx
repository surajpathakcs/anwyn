import { memo, useEffect, useMemo, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { warnOnce } from "../internal/dev";
import { srOnly } from "../internal/sr-only";
import { Ask } from "./ask";
import { brief, rowsOf } from "./data";
import type { TraceWords, TraceProps, TraceState, TraceStep } from "./types";

/** A dot while it goes on, and a tick or a cross that is drawn over it. */
export const Mark = ({ state }: { state: TraceState }): ReactElement => (
  <svg className="anwyn-trace-mark" data-state={state} viewBox="0 0 20 20" focusable="false" aria-hidden="true">
    <circle cx="10" cy="10" r="3.25" />
    <path pathLength="1" d="M5.75 10.5 8.75 13.5 14.25 7" />
    <path pathLength="1" d="M6.5 6.5 13.5 13.5M13.5 6.5 6.5 13.5" />
  </svg>
);

export const Chevron = (): ReactElement => (
  <svg className="anwyn-trace-chevron" viewBox="0 0 16 16" focusable="false" aria-hidden="true">
    <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
  </svg>
);

const Input = memo(function Input({ input }: { input: unknown }): ReactElement {
  const rows = useMemo(() => rowsOf(input), [input]);
  const start = brief(input);
  if (rows.length === 0) return <p className="anwyn-trace-given">{start}</p>;
  return (
    <details className="anwyn-trace-input">
      <summary>
        <Chevron />
        <span>{start}</span>
      </summary>
      <dl>
        {rows.map(({ key, depth, name, value }) => (
          <div key={key} style={{ "--anwyn-trace-depth": depth } as CSSProperties}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
});

interface StepProps {
  step: TraceStep;
  /** How long it has taken, in words. */
  time: string | null;
  titleId: string;
  /** It came while the reader was here. */
  fresh: boolean;
  labels: TraceWords;
  onDecide: TraceProps["onDecide"];
  line: RefObject<HTMLElement | null>;
}

const isThere = (node: ReactNode): boolean => node !== undefined && node !== null && node !== "" && node !== false;

export function Step({ step, time, titleId, fresh, labels, onDecide, line }: StepProps): ReactElement {
  const { id, title, state, text, input, output } = step;
  const isUnheard = state === "asking" && !onDecide;
  useEffect(() => {
    if (isUnheard) warnOnce("trace-decide", "Trace: a step asks, but there is no onDecide, so it has no buttons.");
  }, [isUnheard]);
  return (
    <li className="anwyn-trace-step" data-state={state} data-anwyn-fresh={fresh ? "" : undefined}>
      <Mark state={state} />
      <div className="anwyn-trace-head">
        <span id={titleId} className="anwyn-trace-title">
          {title}
        </span>
        <span style={srOnly}>, {labels.states[state]}</span>
        {time === null ? null : <span className="anwyn-trace-time">{time}</span>}
      </div>
      {isThere(text) && <div className="anwyn-trace-text">{text}</div>}
      {input !== undefined && input !== null && <Input input={input} />}
      {isThere(output) && <div className="anwyn-trace-output">{output}</div>}
      {state === "asking" && onDecide && <Ask {...{ id, titleId, input, labels, onDecide, line }} />}
    </li>
  );
}
