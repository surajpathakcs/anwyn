// Says whether the column has more above (data-anwyn-under) or below (data-anwyn-more).
// internal/use-edges.ts only looks sideways.
import { useEffect, type RefObject } from "react";

export function useScrollEdges(scroller: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const look = (): void => {
      el.toggleAttribute("data-anwyn-under", el.scrollTop > 1);
      el.toggleAttribute("data-anwyn-more", el.scrollHeight - el.clientHeight - el.scrollTop > 1);
    };
    look();
    el.addEventListener("scroll", look, { passive: true });
    const watch = new ResizeObserver(look);
    watch.observe(el);
    if (el.firstElementChild) watch.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", look);
      watch.disconnect();
    };
  }, [scroller]);
}
