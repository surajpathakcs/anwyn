// Sizes the one sheet to the open panel and puts it under that panel's button.
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { sheetLeft } from "./geometry";

const PAD = 12;

export function usePlace(nav: RefObject<HTMLElement | null>, open: string | null): void {
  const was = useRef(false);

  useIsoLayoutEffect(() => {
    const root = nav.current;
    const header = root?.closest("header");
    const from = was.current;
    was.current = open !== null;
    if (!root || !header || open === null) return;
    const button = root.querySelector<HTMLElement>('[aria-expanded="true"]');
    const panels = [...root.querySelectorAll<HTMLElement>(".anwyn-navbar-panel")];
    const panel = panels.find((p) => p.dataset.anwynFor === open);
    if (!button || !panel) return;

    const place = (): void => {
      const bar = header.getBoundingClientRect();
      const at = button.getBoundingClientRect();
      const total = header.clientWidth;
      const width = panel.offsetWidth;
      const left = sheetLeft(at.left + at.width / 2 - bar.left, width, total, PAD);
      panel.style.left = `${left}px`;
      const vars = {
        left,
        right: Math.max(0, total - left - width),
        height: panel.offsetHeight,
        // As tall as the tallest, so only the clip has to move.
        room: Math.max(...panels.map((p) => p.offsetHeight)),
      };
      for (const [name, px] of Object.entries(vars)) root.style.setProperty(`--anwyn-navbar-sheet-${name}`, `${px}px`);
    };

    // From closed it appears in place instead of travelling there.
    root.toggleAttribute("data-anwyn-jumps", !from);
    place();
    if (!from) {
      root.getBoundingClientRect();
      root.removeAttribute("data-anwyn-jumps");
    }
    const watch = new ResizeObserver(place);
    watch.observe(header);
    watch.observe(panel);
    return () => watch.disconnect();
  }, [nav, open]);
}
