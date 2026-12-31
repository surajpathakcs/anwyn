// Turns the bar into the phone menu when the row doesn't fit. Written straight to the header, so nothing renders.
import type { RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

const PARTS = ":scope > :is(.anwyn-navbar-brand, .anwyn-navbar-nav, .anwyn-navbar-end)";

/** What the row would take with nothing squeezed. */
function natural(header: HTMLElement, row: HTMLElement): number {
  header.setAttribute("data-anwyn-measuring", "");
  const style = getComputedStyle(row);
  const px = (value: string): number => parseFloat(value) || 0;
  const parts = [...row.querySelectorAll<HTMLElement>(PARTS)];
  const width = parts.reduce(
    (sum, part) => sum + part.offsetWidth,
    px(style.paddingLeft) + px(style.paddingRight) + px(style.columnGap) * (parts.length - 1),
  );
  header.removeAttribute("data-anwyn-measuring");
  return width;
}

export function useFit(header: RefObject<HTMLElement | null>, hasEnd: boolean): void {
  useIsoLayoutEffect(() => {
    const el = header.current;
    const row = el?.querySelector<HTMLElement>(":scope > .anwyn-navbar-in > .anwyn-navbar-row");
    const nav = row?.querySelector<HTMLElement>(":scope > .anwyn-navbar-nav");
    if (!el || !row || !nav) return;
    // Kept from when the row last showed: hidden, it has no width to ask for.
    let need = 0;
    let frame = 0;
    const look = (): void => {
      if (getComputedStyle(nav).display !== "none") need = natural(el, row);
      if (row.clientWidth > 0) el.toggleAttribute("data-anwyn-crowded", need > row.clientWidth + 1);
    };
    // New words or typefaces: bring the row back to measure it. It's all one task, so it is never painted.
    const again = (): void => {
      if (row.clientWidth === 0) return;
      el.removeAttribute("data-anwyn-crowded");
      need = 0;
      look();
    };
    look();

    const sizes = new ResizeObserver((entries) => {
      cancelAnimationFrame(frame);
      // The row's own width is answered at once. Its contents wait a frame, or the browser reports a resize loop.
      if (entries.every((entry) => entry.target === row)) look();
      else if (entries.some((entry) => entry.target === row)) again();
      else frame = requestAnimationFrame(again);
    });
    const words = new MutationObserver(again);
    sizes.observe(row);
    for (const part of row.querySelectorAll(
      ":scope > .anwyn-navbar-brand, .anwyn-navbar-list, :scope > .anwyn-navbar-end",
    )) {
      sizes.observe(part);
      words.observe(part, { subtree: true, childList: true, characterData: true });
    }

    let alive = true;
    const { fonts } = document;
    void fonts.ready.then(() => {
      if (alive) again();
    });
    if ("addEventListener" in fonts) fonts.addEventListener("loadingdone", again);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      words.disconnect();
      if ("removeEventListener" in fonts) fonts.removeEventListener("loadingdone", again);
      el.removeAttribute("data-anwyn-crowded");
    };
  }, [header, hasEnd]);
}
