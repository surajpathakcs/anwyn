import { useEffect, type RefObject } from "react";
import { clamp } from "../internal/math";
import { useLatest } from "../internal/ref";
import type { Stroke } from "./drawing";
import { createPad } from "./pad";

/** Puts the pen engine on the pad while there is one. */
export function usePad(
  surface: RefObject<SVGSVGElement | null>,
  live: RefObject<SVGPathElement | null>,
  options: { weight: number; disabled: boolean; done: (stroke: Stroke) => void },
): void {
  const latest = useLatest(options);
  useEffect(() => {
    if (!surface.current || !live.current) return;
    const pad = createPad(surface.current, live.current, {
      weight: () => clamp(latest.current.weight || 1, 0.5, 3),
      off: () => latest.current.disabled,
      done: (stroke) => latest.current.done(stroke),
    });
    return () => pad.dispose();
  }, [surface, live, latest]);
}
