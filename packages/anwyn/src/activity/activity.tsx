import { useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Foot, Weekdays } from "./around";
import { Grid } from "./grid";
import type { ActivityProps } from "./types";
import { useActivity } from "./use-activity";
import { useEngines } from "./use-engines";

/** A year of days in small squares, darker the more was done. Touching a day says what it holds. */
export function Activity({
  days,
  from,
  to,
  label,
  describe,
  steps,
  weekStart,
  locale,
  href,
  onSelect,
  summary = true,
  labels,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: ActivityProps): ReactElement {
  const state = useActivity({ days, from, to, describe, steps, weekStart, locale, labels, onSelect });
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const weeks = state.weeks.length;
  const onPage = useEngines({ root, scroller, tip }, state.range, weeks);
  // The tide takes 900 ms: 540 to reach the last week, and 360 for each square to arrive.
  const each = { "--anwyn-activity-each": `${540 / Math.max(1, weeks - 1)}ms` } as CSSProperties;

  return (
    <div
      role="group"
      aria-label={label}
      {...rest}
      ref={useMergedRefs(ref, root)}
      className={cx("anwyn-activity", className)}
      style={{ ...each, ...style }}
      data-anwyn-theme={theme}
    >
      {weeks ? (
        <>
          <p style={srOnly}>{state.said.join(". ")}</p>
          <div className="anwyn-activity-frame">
            <Weekdays {...state.tongue} />
            <div ref={scroller} className="anwyn-activity-scroll">
              <Grid label={label} state={state} href={href} pressable={Boolean(onSelect)} />
            </div>
          </div>
          <Foot labels={state.labels} onPage={onPage} />
          {summary ? (
            <p className="anwyn-activity-summary" aria-hidden="true">
              {state.said.join(" · ")}
            </p>
          ) : null}
          <div ref={tip} popover="manual" className="anwyn-activity-tip" aria-hidden="true" />
        </>
      ) : null}
    </div>
  );
}
