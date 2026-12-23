// Says whether a sideways scroller has more before it (data-anwyn-under) or after it (data-anwyn-more).
import { useEffect, type RefObject } from "react";

export function useEdges(scroller: RefObject<HTMLElement | null>, count: number): void {
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const look = (): void => {
      // Negative from right to left.
      const gone = Math.abs(el.scrollLeft);
      el.toggleAttribute("data-anwyn-under", gone > 1);
      el.toggleAttribute("data-anwyn-more", el.scrollWidth - el.clientWidth - gone > 1);
    };
    look();
    el.addEventListener("scroll", look, { passive: true });
    const watch = new ResizeObserver(look);
    watch.observe(el);
    for (const child of el.children) watch.observe(child);
    return () => {
      el.removeEventListener("scroll", look);
      watch.disconnect();
    };
  }, [scroller, count]);
}
