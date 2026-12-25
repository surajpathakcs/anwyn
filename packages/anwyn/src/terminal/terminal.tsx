import { useMemo, useRef, type FocusEvent, type MouseEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Line, Rest, type Turn } from "./line";
import { placeAt, planOf } from "./plan";
import type { TerminalLabels, TerminalProps, TerminalStep } from "./types";
import { useClock } from "./use-clock";
import { useCopy } from "./use-copy";

const ENGLISH: TerminalLabels = {
  terminal: "Terminal",
  copy: "Copy",
  copied: "Copied",
  refused: "Couldn't copy: select it by hand",
  skip: "Skip",
  again: "Play again",
};

/** What the timing goes by. An app may write its steps anew each time it draws. */
const wordsOf = (steps: readonly TerminalStep[]): string =>
  JSON.stringify(steps.map((step) => ("out" in step ? { out: 0, after: step.after } : step)));

/** A command that types itself, there to be copied. All of it is in the page from the start, at its full height. */
export function Terminal({
  steps,
  title,
  when = "view",
  prompt = "$",
  copy = true,
  labels,
  theme = "auto",
  className,
  ref,
  ...rest
}: TerminalProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const says = { ...ENGLISH, ...labels };
  const words = wordsOf(steps);
  const plan = useMemo(() => planOf(JSON.parse(words) as TerminalStep[]), [words]);
  const { ms, skip, again } = useClock(root, plan, when);
  const calm = useReducedMotion();
  const { step: now, shows, typed } = placeAt(plan, calm ? Infinity : ms);
  const isOver = now >= steps.length;
  const commands = steps.flatMap((step) => ("run" in step ? [step.run] : [])).join("\n");
  const [copied, onCopy] = useCopy(commands);

  const turnOf = (i: number): Turn => (i < now ? "done" : i === now ? "now" : "yet");
  /** A press anywhere on it, unless it was on something in it, or to select. */
  const onPress = (event: MouseEvent<HTMLElement>): void => {
    if (isOver || (event.target as Element).closest("a, button")) return;
    if (window.getSelection()?.isCollapsed !== false) skip();
  };
  /** Focus is never on something that can't be seen yet. */
  const onFocus = (event: FocusEvent<HTMLElement>): void => {
    if (!isOver && event.target.closest('[data-anwyn-turn="yet"], [data-anwyn-turn="now"]')) skip();
  };
  /** One button does both: the second press of a double click is not for what the first one made of it. */
  const onButton = (event: MouseEvent<HTMLElement>): void => {
    if (event.detail > 1) return;
    if (isOver) again();
    else skip();
  };

  return (
    <figure
      aria-label={title ?? says.terminal}
      {...rest}
      ref={rootRef}
      className={cx("anwyn-terminal", className)}
      data-anwyn-theme={theme}
      data-anwyn-over={isOver || undefined}
    >
      <div className="anwyn-terminal-bar">
        {title ? <figcaption>{title}</figcaption> : <span />}
        {calm ? null : (
          <button type="button" aria-label={isOver ? says.again : says.skip} onClick={onButton}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d={isOver ? "M12.6 6A5 5 0 1 0 13 8.6M13 3.2v3h-3" : "m4 4 4.5 4L4 12M9 4l4.5 4L9 12"} />
            </svg>
          </button>
        )}
        {copy && commands ? (
          <button type="button" aria-label={says.copy} data-anwyn-copy={copied} onClick={onCopy}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              {copied === "copied" ? (
                <path d="m3.5 8.5 3 3 6-6.75" />
              ) : (
                <path d="M6.75 5.25h5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1ZM3.25 10.25v-6.5a1 1 0 0 1 1-1h5.5" />
              )}
            </svg>
          </button>
        ) : null}
      </div>
      {/* The button above does the same for the keyboard. */}
      <div className="anwyn-terminal-page" dir="ltr" onClick={onPress} onFocus={onFocus}>
        {steps.map((step, i) => (
          <Line
            key={i}
            step={step}
            turn={turnOf(i)}
            shows={i === now && shows}
            typed={i === now ? typed : 0}
            prompt={prompt}
          />
        ))}
        <Rest prompt={prompt} turn={isOver ? "now" : "yet"} />
      </div>
      <span role="status" style={srOnly}>
        {copied === "copied" ? says.copied : copied === "refused" ? says.refused : ""}
      </span>
    </figure>
  );
}
