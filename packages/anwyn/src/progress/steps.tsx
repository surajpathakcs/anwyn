import type { MouseEvent, ReactElement } from "react";
import { cx } from "../internal/cx";
import { srOnly } from "../internal/sr-only";
import type { StepsProps } from "./types";

/** The button goes away once its step is current, so the step itself takes the focus. */
function hold(event: MouseEvent<HTMLButtonElement>): void {
  const step = event.currentTarget.parentElement;
  if (!step) return;
  step.toggleAttribute("data-anwyn-pointed", event.detail > 0);
  step.focus({ preventScroll: true });
}

/** Steps in order: the finished ones ticked, a line filling to the next and a ring closing round it. */
export function Steps({
  steps,
  current,
  onStepPress,
  direction = "row",
  labels,
  theme = "auto",
  className,
  ...rest
}: StepsProps): ReactElement {
  const done = labels?.done ?? "Done";
  return (
    <div {...rest} className={cx("anwyn-steps", className)} data-anwyn-theme={theme}>
      <div className="anwyn-steps-in">
        <ol role="list" className="anwyn-steps-list" data-direction={direction}>
          {steps.map((step, i) => {
            const state = i < current ? "done" : i === current ? "current" : "todo";
            const button = state === "done" && onStepPress !== undefined;
            return (
              <li
                key={step.id}
                className="anwyn-steps-step"
                data-state={state}
                aria-current={state === "current" ? "step" : undefined}
                tabIndex={-1}
                onKeyDown={(event) => event.currentTarget.removeAttribute("data-anwyn-pointed")}
                onBlur={(event) => event.currentTarget.removeAttribute("data-anwyn-pointed")}
              >
                <span className="anwyn-steps-mark" aria-hidden="true">
                  <svg viewBox="0 0 32 32">
                    <circle className="anwyn-steps-ring" cx="16" cy="16" r="15" pathLength={1} />
                    <path className="anwyn-steps-tick" d="m10.5 16.5 4 4 7-8.5" pathLength={1} />
                  </svg>
                  <span className="anwyn-steps-number">{i + 1}</span>
                </span>
                <span className="anwyn-steps-words" aria-hidden={button || undefined}>
                  <span className="anwyn-steps-label">{step.label}</span>
                  {step.detail === undefined ? null : <span className="anwyn-steps-detail">{step.detail}</span>}
                  {state === "done" ? <span style={srOnly}>, {done}</span> : null}
                </span>
                {button ? (
                  <button
                    type="button"
                    className="anwyn-steps-button"
                    onClick={(event) => {
                      hold(event);
                      onStepPress(i);
                    }}
                  >
                    <span style={srOnly}>
                      {step.label}, {done}
                    </span>
                  </button>
                ) : null}
                <span className="anwyn-steps-line" aria-hidden="true" />
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
