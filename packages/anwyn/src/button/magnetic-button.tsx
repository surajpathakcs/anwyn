import { useEffect, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { createMagnet } from "./magnet";
import { Shell } from "./shell";
import type { Action, MagneticButtonProps, WithRender } from "./types";

/** Drawn to a mouse that comes near, its words a little further than its body. Let go and it swings back. */
export function MagneticButton(props: WithRender<MagneticButtonProps>): ReactElement;
export function MagneticButton(props: MagneticButtonProps): ReactElement;
export function MagneticButton({
  children,
  strength = 0.25,
  reach = 48,
  ref,
  className,
  ...rest
}: MagneticButtonProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(root, ref);
  const options = useLatest({ strength, reach });
  const still = useReducedMotion();

  useEffect(() => {
    if (still || !root.current) return;
    const magnet = createMagnet(root.current, () => options.current);
    return () => magnet.dispose();
  }, [still, options]);

  return (
    // The ref is for a button or a link, whichever this is.
    <Shell {...({ ...rest, ref: merged } as Action)} className={cx("anwyn-button-magnetic", className)}>
      <span className="anwyn-button-words">{children}</span>
    </Shell>
  );
}
