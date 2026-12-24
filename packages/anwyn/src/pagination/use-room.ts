// Says when the numbers don't fit, before that's drawn.
import type { RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

/** Marks the root with data-anwyn-narrow. By hand: it changes only what shows, and is asked about while resizing. */
export function useRoom(root: RefObject<HTMLElement | null>): void {
  useIsoLayoutEffect(() => {
    const el = root.current;
    const row = el?.querySelector<HTMLElement>(".anwyn-pages-row");
    const list = el?.querySelector<HTMLElement>(".anwyn-pages-list");
    if (!el || !row || !list) return;
    const look = (): void => {
      const style = getComputedStyle(el);
      const room = el.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      const steps = [...row.querySelectorAll<HTMLElement>(".anwyn-pages-step")];
      const need = steps.reduce((sum, step) => sum + step.offsetWidth, list.offsetWidth);
      el.toggleAttribute("data-anwyn-narrow", need > room + 1);
      el.setAttribute("data-anwyn-placed", "");
    };
    look();
    const watch = new ResizeObserver(look);
    watch.observe(el);
    watch.observe(list);
    return () => watch.disconnect();
  }, [root]);
}
