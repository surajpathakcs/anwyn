import { useEffect, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { createPour } from "./pour";
import { Shell } from "./shell";
import type { Action, PourButtonProps, WithRender } from "./types";

/** An outline that fills with ink from where you point, turning its words as it passes, and runs out where you leave. */
export function PourButton(props: WithRender<PourButtonProps>): ReactElement;
export function PourButton(props: PourButtonProps): ReactElement;
export function PourButton({ children, ref, className, ...rest }: PourButtonProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(root, ref);
  const face = useRef<HTMLSpanElement>(null);
  const ring = useRef<SVGPathElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    if (still || !root.current || !face.current || !ring.current) return;
    return createPour(root.current, face.current, ring.current);
  }, [still]);

  return (
    // The ref is for a button or a link, whichever this is.
    <Shell {...({ ...rest, ref: merged } as Action)} variant="plain" className={cx("anwyn-button-pour", className)}>
      <span className="anwyn-button-words">{children}</span>
      <span ref={face} className="anwyn-button-poured" aria-hidden="true">
        <span className="anwyn-button-words">{children}</span>
        <svg focusable="false">
          <path ref={ring} />
        </svg>
      </span>
    </Shell>
  );
}
