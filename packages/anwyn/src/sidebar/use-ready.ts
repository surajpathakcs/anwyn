// Lets the width move only once it has been painted, so a remembered folding doesn't play on arrival.
import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";

export function useReady(root: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => root.current?.setAttribute("data-anwyn-ready", ""));
    });
    return () => cancelAnimationFrame(frame);
  }, [root]);
}
