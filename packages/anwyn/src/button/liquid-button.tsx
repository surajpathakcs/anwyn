import { useEffect, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { Disc } from "./arrow";
import { createDrop } from "./drop";
import { Shell } from "./shell";
import type { Action, LiquidButtonProps, WithRender } from "./types";

/** Its arrow draws away in a drop, on a neck that thins and snaps, and flows back when you leave. */
export function LiquidButton(props: WithRender<LiquidButtonProps>): ReactElement;
export function LiquidButton(props: LiquidButtonProps): ReactElement;
export function LiquidButton({ children, icon, ref, className, ...rest }: LiquidButtonProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(root, ref);
  const path = useRef<SVGPathElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    if (still || !root.current || !path.current) return;
    return createDrop(root.current, path.current);
  }, [still]);

  return (
    // The ref is for a button or a link, whichever this is.
    <Shell {...({ ...rest, ref: merged } as Action)} className={cx("anwyn-button-liquid", className)}>
      <svg className="anwyn-button-shape" aria-hidden="true" focusable="false">
        <path ref={path} />
      </svg>
      <span className="anwyn-button-words">{children}</span>
      <Disc icon={icon} />
    </Shell>
  );
}
