// One light over the whole grid. The grid knows where the mouse is and each card knows where it lies, so a move writes
// two variables however many cards there are, and the light passes from one card's edge to the next.
import { useCallback, type PointerEvent, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

export function useLight(grid: RefObject<HTMLElement | null>): (event: PointerEvent<HTMLElement>) => void {
  useIsoLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = (): void => {
      for (const card of el.children) {
        if (!(card instanceof HTMLElement)) continue;
        card.style.setProperty("--anwyn-bento-left", `${card.offsetLeft}px`);
        card.style.setProperty("--anwyn-bento-top", `${card.offsetTop}px`);
      }
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    const cards = new MutationObserver(measure);
    cards.observe(el, { childList: true });
    return () => {
      watch.disconnect();
      cards.disconnect();
    };
  }, [grid]);

  return useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    el.style.setProperty("--anwyn-bento-x", `${Math.round(event.clientX - box.left)}px`);
    el.style.setProperty("--anwyn-bento-y", `${Math.round(event.clientY - box.top)}px`);
  }, []);
}
