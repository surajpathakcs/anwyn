import { memo, useEffect, useRef, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { press } from "../internal/press";
import { useLatest } from "../internal/ref";
import type { Point } from "./layout";
import type { FlowStep } from "./types";

/** What a step can do. The same object every time, so that a step is only drawn again when it changes itself. */
export interface StepActs {
  measure: (id: string, el: HTMLElement) => () => void;
  toSheet: (clientX: number, clientY: number) => Point;
  carry: (id: string, place: Point) => void;
  drop: (id: string, place: Point) => void;
  /** Put back where it was. */
  cancel: (id: string, place: Point) => void;
  press: (id: string) => void;
  focus: (id: string) => void;
  remove: (id: string) => void;
  startLine: (id: string, event: { pointerId: number; clientX: number; clientY: number } | null) => void;
}

interface StepViewProps {
  step: FlowStep;
  x: number;
  y: number;
  acts: StepActs;
  name: string;
  about: string;
  joinLabel: string | null;
  removeLabel: string | null;
  isMovable: boolean;
  isPressable: boolean;
  /** A line is being drawn, and could end here. */
  isTarget: boolean;
  renderStep?: (step: FlowStep) => ReactNode;
}

const arrows: Record<string, Point | undefined> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export const StepView = memo(function StepView(props: StepViewProps): ReactElement {
  const { step, x, y, acts, name, about, joinLabel, removeLabel, isMovable, isPressable, isTarget, renderStep } = props;
  const el = useRef<HTMLDivElement>(null);
  const place = useLatest({ x, y });
  const { id } = step;
  useEffect(() => (el.current ? acts.measure(id, el.current) : undefined), [acts, id]);

  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return;
    const by = arrows[event.key];
    if (by && isMovable) {
      event.preventDefault();
      const far = event.shiftKey ? 48 : 8;
      acts.drop(id, { x: place.current.x + by.x * far, y: place.current.y + by.y * far });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      acts.press(id);
    } else if ((event.key === "Delete" || event.key === "Backspace") && removeLabel !== null) {
      event.preventDefault();
      acts.remove(id);
    }
  };

  return (
    <div
      ref={el}
      className="anwyn-flow-step"
      style={{ translate: `${String(x)}px ${String(y)}px` }}
      role={isPressable || isTarget ? "button" : "group"}
      tabIndex={0}
      aria-label={name}
      aria-description={about || undefined}
      data-anwyn-flow-step={id}
      data-anwyn-movable={isMovable ? "" : undefined}
      data-anwyn-pressable={isPressable || isTarget ? "" : undefined}
      data-anwyn-target={isTarget ? "" : undefined}
      data-anwyn-status={step.status}
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        // A press has its own idea of where to look.
        if (event.currentTarget.matches(":focus-visible")) acts.focus(id);
      }}
      onClick={(event) => {
        if (!(event.target as Element).closest("button, a, input, select, textarea")) acts.press(id);
      }}
      onPointerDown={(event) => {
        if (!isMovable || event.button !== 0 || (event.target as Element).closest("button, a, input, select, textarea"))
          return;
        let from = { x: 0, y: 0 };
        let start = place.current;
        let last = start;
        stop.current?.();
        stop.current = press(event, {
          lift: (clientX, clientY) => {
            from = acts.toSheet(clientX, clientY);
            start = place.current;
            last = start;
            el.current?.toggleAttribute("data-anwyn-carried", true);
          },
          move: (clientX, clientY) => {
            const now = acts.toSheet(clientX, clientY);
            last = { x: Math.round(start.x + now.x - from.x), y: Math.round(start.y + now.y - from.y) };
            acts.carry(id, last);
          },
          end: (keep) => {
            el.current?.removeAttribute("data-anwyn-carried");
            if (keep) acts.drop(id, last);
            else acts.cancel(id, start);
          },
        });
      }}
    >
      {renderStep ? (
        renderStep(step)
      ) : (
        <span className="anwyn-flow-body">
          {step.icon ? <span className="anwyn-flow-icon">{step.icon}</span> : null}
          <span className="anwyn-flow-words">
            <span className="anwyn-flow-title">{step.title}</span>
            {step.text ? <span className="anwyn-flow-text">{step.text}</span> : null}
          </span>
          {step.status ? <span className="anwyn-flow-mark" aria-hidden="true" /> : null}
        </span>
      )}
      {joinLabel === null ? null : (
        <button
          type="button"
          className="anwyn-flow-handle"
          aria-label={joinLabel}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            // Drawn with the pointer from here on; a plain press arrives as a click.
            acts.startLine(id, event);
          }}
          onClick={() => acts.startLine(id, null)}
        />
      )}
      {removeLabel === null ? null : (
        <button type="button" className="anwyn-flow-cross" aria-label={removeLabel} onClick={() => acts.remove(id)}>
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m3 3 6 6m0-6-6 6" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
});
