import { useRef, type ElementType, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useMergedRefs } from "../internal/ref";
import { STAGGER } from "./lines";
import { split, textOf } from "./split";
import type { HeadlineProps } from "./types";
import { useHeadline } from "./use-headline";

const seconds = (value: number | undefined, fallback: number): number =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, value) : fallback;

/** Big words that arrive once: each line rises from behind its own edge, in the reading order. */
export function Headline({
  children,
  as = "h2",
  by = "line",
  effect = "rise",
  delay,
  stagger,
  when = "view",
  replay = false,
  onArrive,
  ref,
  className,
  ...rest
}: HeadlineProps): ReactElement {
  const own = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(ref, own);
  const { phase, live } = useHeadline(own, {
    by,
    effect,
    delay: seconds(delay, 0),
    stagger: seconds(stagger, STAGGER[by]),
    when,
    replay,
    text: textOf(children),
    onArrive,
  });

  const Tag: ElementType = as;
  return (
    <Tag
      {...rest}
      ref={merged}
      className={cx("anwyn-headline", className)}
      data-anwyn-state={phase}
      data-anwyn-effect={effect}
      data-anwyn-by={by}
      data-anwyn-live={live ? "" : undefined}
    >
      {split(children, phase === "playing" ? by : null)}
    </Tag>
  );
}
