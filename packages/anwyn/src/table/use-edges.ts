// Says whether there is more table under the pinned column, or past the far edge.
import { useEffect, type RefObject } from "react";

export function useEdges(scroller: RefObject<HTMLElement | null>): void {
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
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(look);
    watch?.observe(el);
    if (el.firstElementChild) watch?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", look);
      watch?.disconnect();
    };
  }, [scroller]);
}
