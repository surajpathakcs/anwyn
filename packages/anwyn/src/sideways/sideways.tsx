import { Children, isValidElement, useEffect, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { clamp } from "../internal/math";
import { useMediaQuery, useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { createRun } from "./engine";
import { createInput } from "./input";
import type { SidewaysProps } from "./types";

/** Where the page's scroll is left alone. */
const SMALL = "(max-width: 47.99em), (pointer: coarse)";

/**
 * A stretch of the page that travels sideways as you scroll down. On touch and narrow windows it is an ordinary
 * sideways scroller.
 */
export function Sideways({
  children,
  label,
  gap,
  pad,
  pace = 1,
  progress = true,
  heading,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: SidewaysProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  const reduced = useReducedMotion();
  const small = useMediaQuery(SMALL);
  const still = reduced || small;
  const speed = clamp(Number.isFinite(pace) ? pace : 1, 0.25, 4);
  const stops = Children.toArray(children);
  const count = stops.length;
  const headed = Boolean(heading);

  useEffect(() => {
    const el = root.current;
    const run = el && createRun(el, { still, pace: speed });
    if (!el || !run) return;
    const unlisten = createInput(el, run, speed);
    return () => {
      unlisten();
      run.dispose();
    };
  }, [still, speed, count, gap, pad, progress, headed]);

  return (
    <section
      {...rest}
      ref={merged}
      className={cx("anwyn-sideways", className)}
      data-anwyn-theme={theme}
      style={{
        ...(gap === undefined ? null : { "--anwyn-sideways-gap": gap }),
        ...(pad === undefined ? null : { "--anwyn-sideways-pad": pad }),
        ...style,
      }}
    >
      <div className="anwyn-sideways-stage">
        {headed ? <div className="anwyn-sideways-heading">{heading}</div> : null}
        <div className="anwyn-sideways-view" role="region" aria-label={label} tabIndex={count > 0 ? 0 : undefined}>
          {/* Safari drops the list from a list without markers unless it is named as one. */}
          <ul className="anwyn-sideways-track" role="list">
            {stops.map((stop, i) => (
              <li key={isValidElement(stop) && stop.key !== null ? stop.key : i} className="anwyn-sideways-stop">
                {stop}
              </li>
            ))}
          </ul>
        </div>
        {progress && count > 0 ? (
          <div className="anwyn-sideways-progress" aria-hidden="true">
            <span />
          </div>
        ) : null}
      </div>
    </section>
  );
}
