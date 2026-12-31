import { useRef, useState, type FocusEvent, type ReactElement, type ReactNode } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { ALL, NONE, isGoing, keyOf, lineKey, sayTime, saySteps, stepTime, wholeTime } from "./line";
import { Chevron, Mark, Step } from "./step";
import type { TraceWords, TraceProps, TraceState } from "./types";
import { useLine, useNow, useSay } from "./use-line";
import { useStory } from "./use-story";

const states: Record<TraceState, string> = {
  waiting: "not started",
  running: "going on",
  done: "done",
  failed: "failed",
  asking: "needs your answer",
};
const words = {
  starting: "Getting started",
  steps: saySteps,
  time: sayTime,
  allow: "Allow",
  refuse: "Don’t",
  allowed: "Allowed",
  refused: "Not allowed",
  lost: "Your answer didn’t get through. Try again.",
  slow: "Still sending. You can try again.",
};

/** What an assistant did, while it does it: one calm line that opens into the whole story. */
export function Trace({
  steps,
  busy = false,
  open,
  defaultOpen,
  onOpenChange,
  onDecide,
  label = "Steps",
  labels: theirs,
  theme = "auto",
  className,
  onFocus,
  onBlur,
  tabIndex,
  ...rest
}: TraceProps): ReactElement {
  const labels: TraceWords = { ...words, ...theirs, states: { ...states, ...theirs?.states } };
  const id = useDomId("anwyn-trace");
  const line = useRef<HTMLButtonElement>(null);
  const story = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLSpanElement>(null);
  /** The root, while the focus is inside. React doesn't hear the blur of what it takes out itself. */
  const inside = useRef<HTMLElement | null>(null);
  const { isOpen, change } = useStory({ steps, open, defaultOpen, onOpenChange }, story, line);
  // Steps that were there from the start do not arrive.
  const [first] = useState(() => new Set(steps.map((step) => step.id)));

  const going = isGoing(steps, busy);
  const asks = steps.some(({ state }) => state === "asking");
  const start = steps.find(({ from }) => from)?.from?.getTime() ?? 0;
  const now = useNow(going && !asks && start > 0, start);
  const target = lineKey(steps, busy);
  const { shown: held, keys } = useLine(target, asks);

  const stepOf = new Map(steps.map((step) => [keyOf(step.id), step]));
  const isHere = (key: string): boolean => stepOf.has(key) || key === (steps.length === 0 ? NONE : ALL);
  // The step it was about may have been taken away.
  const shown = isHere(held) ? held : target;
  const all = shown === held ? keys : [shown];

  const failed = steps.filter(({ state }) => state === "failed").length;
  const whole = wholeTime(steps, going, now);
  // While it goes on, only whole seconds: tenths would flicker.
  const time = whole === null || (going && whole < 1000) ? null : labels.time(whole);
  const state = stepOf.get(shown)?.state ?? (shown === NONE ? "running" : failed === steps.length ? "failed" : "done");
  const notable = state === "asking" || (state === "failed" && shown !== ALL);
  const ending = notable ? labels.states[state] : shown === ALL ? (time ?? "") : "";
  const said = useSay(title, notable ? `${shown} ${state}` : shown, ending, notable);

  const titleOf = (key: string): ReactNode =>
    stepOf.get(key)?.title ?? (key === NONE ? labels.starting : labels.steps(steps.length, failed));

  const isBare = steps.length === 0 && !busy;

  // Everything that could hold the focus may be taken away at once: it stays here, not on the page.
  useIsoLayoutEffect(() => {
    const box = inside.current;
    const at = document.activeElement;
    // The root holds it only while there's no line.
    const isParked = at === box && line.current !== null && tabIndex === undefined;
    if (box && (at === document.body || isParked)) (line.current ?? box).focus({ preventScroll: true });
  });

  return (
    <div
      role="group"
      aria-label={label}
      {...rest}
      className={cx("anwyn-trace", className)}
      data-anwyn-theme={theme}
      tabIndex={tabIndex ?? (isBare ? -1 : undefined)}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        inside.current = event.currentTarget;
        onFocus?.(event);
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        // Still the active one when it's only the window that lost the focus.
        if (document.activeElement !== event.target) inside.current = null;
        onBlur?.(event);
      }}
    >
      {isBare ? null : (
        <button
          ref={line}
          type="button"
          className="anwyn-trace-line"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => change(!isOpen)}
        >
          <Mark state={state} />
          <span className="anwyn-trace-roll">
            {all.filter(isHere).map((key) => (
              <span
                key={key}
                className="anwyn-trace-now"
                aria-hidden={key === shown ? undefined : true}
                data-anwyn-leaving={key === shown ? undefined : ""}
                data-anwyn-end={key === ALL ? "" : undefined}
              >
                <span ref={key === shown ? title : undefined}>{titleOf(key)}</span>
                {/* Unheard while it ticks, or the button's name would change every second. */}
                {time === null ? null : (
                  <span className="anwyn-trace-time" aria-hidden={going || undefined}>
                    {time}
                  </span>
                )}
              </span>
            ))}
          </span>
          <Chevron />
        </button>
      )}
      <div id={id} ref={story} className="anwyn-trace-story" data-open={isOpen ? "" : undefined} inert={!isOpen}>
        <ol role="list">
          {steps.map((step) => {
            const ms = stepTime(step, now);
            const short = ms === null || (step.state === "running" && ms < 1000);
            return (
              <Step
                key={step.id}
                step={step}
                time={short ? null : labels.time(ms)}
                titleId={`${id}-${encodeURIComponent(step.id)}`}
                fresh={!first.has(step.id)}
                labels={labels}
                onDecide={onDecide}
                line={line}
              />
            );
          })}
        </ol>
      </div>
      <div style={srOnly} aria-live="polite">
        {said}
      </div>
    </div>
  );
}
