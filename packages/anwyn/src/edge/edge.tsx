import { useEffect, useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { runEdge } from "./engine";
import type { EdgeProps } from "./types";

const number = (value: number, fallback: number): number => (Number.isFinite(value) ? Math.max(0, value) : fallback);

/** Light that runs along an edge as it would on metal or glass, and says something. */
export function Edge({
  children,
  kind = "glint",
  when = "always",
  colour,
  width = 2,
  pace = 1,
  theme = "auto",
  ref,
  className,
  style,
  ...rest
}: EdgeProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(ref, root);
  const still = useReducedMotion();
  const speed = number(pace, 1);

  useEffect(() => {
    const el = root.current;
    return el ? runEdge(el, { kind, when, pace: speed, still: still || speed === 0 }) : undefined;
  }, [kind, when, speed, still]);

  // Browsers cut a mask at whole px: half a px would come out as one on the left and two on the right.
  const own: Record<string, string> = {
    "--anwyn-edge-width": `${String(Math.max(1, Math.round(number(width, 2))))}px`,
  };
  if (colour) own["--anwyn-edge-light"] = colour;
  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-edge", className)}
      style={{ ...(own as CSSProperties), ...style }}
      data-anwyn-kind={kind}
      data-anwyn-theme={theme}
    >
      {children}
    </div>
  );
}
