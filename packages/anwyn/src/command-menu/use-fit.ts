// Lets the list grow and shrink smoothly as the results change.
import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

/** `typed` is what the results depend on. */
export function useFit(list: RefObject<HTMLElement | null>, typed: string): void {
  const last = useRef<{ typed: string; height: number } | null>(null);
  useIsoLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const before = last.current;
    if (before?.typed === typed) return;
    // Where it's drawn now, which may be halfway to the last height.
    const from = el.getAnimations().length > 0 ? el.offsetHeight : before?.height;
    for (const move of el.getAnimations()) move.cancel();
    const height = el.offsetHeight;
    last.current = { typed, height };
    if (from === undefined || from === height || prefersReducedMotion()) return;
    el.animate({ height: [`${from}px`, `${height}px`] }, { duration: 280, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
  }, [list, typed]);
}
