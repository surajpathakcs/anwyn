"use client";

import type { CSSProperties, ElementType, ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { split } from "./split";
import type { LitTextProps } from "./types";
import { useLight } from "./use-light";

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/** Text that lights up word by word as it scrolls past, and dims again when you scroll back. */
export function LitText({
  children,
  as = "p",
  ref,
  start: startProp = 0.85,
  end: endProp = 0.45,
  spread: spreadProp = 3,
  once = false,
  theme = "auto",
  className,
  style,
  ...rest
}: LitTextProps): ReactElement {
  let start = clamp(Number.isFinite(startProp) ? startProp : 0.85, -1, 2);
  let end = clamp(Number.isFinite(endProp) ? endProp : 0.45, -1, 2);
  if (start <= end) {
    if (start < end) {
      warnOnce("lit-range", "LitText: start should be lower on the screen than end (a bigger number); swapped them.");
      [start, end] = [end, start];
    } else {
      end = start - 0.1;
    }
  }
  const spread = clamp(Math.round(Number.isFinite(spreadProp) ? spreadProp : 3), 1, 12);

  const still = useReducedMotion();
  const counter = { n: 0 };
  const content = split(children, counter);
  const n = counter.n;

  const { own, state } = useLight({ still, start, end, once, n });
  const merged = useMergedRefs<HTMLElement>(ref, own);

  const Tag: ElementType = as;
  return (
    <Tag
      {...rest}
      ref={merged}
      className={cx("anwyn-lit", className)}
      data-anwyn-theme={theme}
      data-anwyn-state={still ? "still" : state}
      style={{ "--anwyn-lit-n": n, "--anwyn-lit-spread": spread, ...style } as CSSProperties}
    >
      {content}
    </Tag>
  );
}
