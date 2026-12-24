import { useContext, useRef, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { FormContext, StepContext } from "./context";
import { glide, running } from "./motion";
import { Summary } from "./summary";
import type { FormButtonProps, FormStatus } from "./types";

/** The width glides as the words change. */
function useWidth(status: FormStatus) {
  const button = useRef<HTMLButtonElement>(null);
  const rest = useRef(0);
  const last = useRef(status);

  useIsoLayoutEffect(() => {
    const el = button.current;
    if (!el || !("ResizeObserver" in window)) return;
    // Told after layout effects have run, so during one it still holds the width from before.
    const watch = new ResizeObserver(() => {
      if (!running(el).length) rest.current = el.getBoundingClientRect().width;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useIsoLayoutEffect(() => {
    const el = button.current;
    if (!el || last.current === status) return;
    last.current = status;
    // Half way there already, it sets off from where it is.
    const from = running(el).length ? el.getBoundingClientRect().width : rest.current;
    glide(el, "width", from, 320);
    const moving = running(el).at(0);
    const settle = (): void => {
      rest.current = el.getBoundingClientRect().width;
    };
    if (moving) void moving.finished.then(settle, () => undefined);
    else settle();
  }, [status]);
  return button;
}

/** The send button: it says what is going on, and can't send twice. */
export function FormButton({ children, className, ref, onClick, ...rest }: FormButtonProps): ReactElement {
  const form = useContext(FormContext);
  const step = useContext(StepContext);
  const status = form?.status ?? "idle";
  const own = useWidth(status);
  const setRef = useMergedRefs(ref, own);
  const register = form?.register;
  useIsoLayoutEffect(() => register?.(), [register]);

  const labels = form?.labels;
  const words = { idle: children, sending: labels?.sending, sent: labels?.sent, failed: labels?.again }[status];
  const held = status === "sending" || status === "sent";

  const button = (
    <button
      type="submit"
      {...rest}
      ref={setRef}
      className={cx("anwyn-form-button", className)}
      data-anwyn-status={status}
      // Not disabled: that would drop the focus on the floor.
      aria-disabled={held || rest["aria-disabled"]}
      onClick={both(onClick, (event) => {
        if (held) event.preventDefault();
      })}
    >
      {status === "sending" ? <span className="anwyn-form-ring" aria-hidden="true" /> : null}
      {status === "sent" ? (
        <svg className="anwyn-form-tick" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 8.5 6.5 12 13 4.5" pathLength={1} />
        </svg>
      ) : null}
      <span>{words}</span>
    </button>
  );

  if (!form) return button;
  return (
    <>
      {/* In a step that isn't showing, the form shows the line itself. */}
      {step?.shown === false ? null : (
        <Summary status={form.status} labels={form.labels} items={form.items} go={form.go} />
      )}
      {step && !step.first ? (
        <div className="anwyn-form-row">
          <button type="button" className="anwyn-form-back" onClick={form.back}>
            {form.labels.back}
          </button>
          {button}
        </div>
      ) : (
        button
      )}
    </>
  );
}
