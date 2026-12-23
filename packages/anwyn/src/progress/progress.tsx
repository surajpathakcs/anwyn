import type { CSSProperties, ReactElement } from "react";
import { cx } from "../internal/cx";
import { clamp } from "../internal/math";
import { srOnly } from "../internal/sr-only";
import type { ProgressProps } from "./types";
import { useGlide } from "./use-glide";

const percent = (value: number): string => `${value}%`;

/** How far along something is: a bar that glides to each value, and a figure that counts with it. */
export function Progress({
  value,
  label,
  status = "busy",
  format = percent,
  note,
  labels,
  theme = "auto",
  className,
  ...rest
}: ProgressProps): ReactElement {
  const known = value === undefined || Number.isNaN(value) ? null : clamp(value, 0, 100);
  const { fill, start, figure, arrived } = useGlide(known, status);
  const word = status === "done" ? (labels?.done ?? "Done") : status === "failed" ? (labels?.failed ?? "Failed") : "";
  const state =
    status === "failed" ? "failed" : status === "done" && arrived ? "done" : known === null ? "unknown" : "busy";

  return (
    <div {...rest} className={cx("anwyn-progress", className)} data-anwyn-theme={theme} data-anwyn-state={state}>
      <div className="anwyn-progress-head">
        <span className="anwyn-progress-label" aria-hidden="true">
          {label}
        </span>
        <span className="anwyn-progress-end" aria-hidden="true">
          <span className="anwyn-progress-figure">{known === null && status !== "done" ? "" : format(figure)}</span>
          <svg className="anwyn-progress-tick" viewBox="0 0 16 16">
            <path d="m3 8.5 3.5 3.5L13 4.5" pathLength={1} />
          </svg>
          <svg className="anwyn-progress-cross" viewBox="0 0 16 16">
            <path d="m4 4 8 8M12 4l-8 8" pathLength={1} />
          </svg>
        </span>
      </div>
      <div
        className="anwyn-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={status === "done" ? 100 : (known ?? undefined)}
        aria-valuetext={word || (known === null ? undefined : format(Math.floor(known)))}
      >
        <span
          ref={fill}
          className="anwyn-progress-fill"
          style={
            {
              "--anwyn-progress-from": `${start[0]}%`,
              "--anwyn-progress-to": `${start[1]}%`,
            } as CSSProperties
          }
        />
      </div>
      {note === undefined ? null : <div className="anwyn-progress-note">{note}</div>}
      <span style={srOnly} aria-live="polite">
        {word && `${label}: ${word}`}
      </span>
    </div>
  );
}
