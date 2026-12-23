// The highlight that glides to the active row of a list. The list needs a position, and a child that
// is drawn from --anwyn-mark-top and --anwyn-mark-height, with a transition unless [data-mark-jumps].
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "./ref";

/** Scrolls the list just enough. By hand, since scrollIntoView would move the page as well. */
function reveal(list: HTMLElement, row: HTMLElement): void {
  // The first row brings what's above it along.
  const top = row === list.querySelector('[role="option"]') ? 0 : row.offsetTop;
  const bottom = row.offsetTop + row.offsetHeight + (parseFloat(getComputedStyle(list).paddingBottom) || 0);
  if (top < list.scrollTop) list.scrollTop = top;
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
}

/**
 * Puts the highlight on the row with the id `active`, and scrolls just enough to show it. It glides, unless the
 * rows themselves changed, which `rows` says by being different.
 */
export function useHighlight(list: RefObject<HTMLElement | null>, active: string | undefined, rows: string): void {
  const last = useRef<string | null>(null);

  useIsoLayoutEffect(() => {
    const el = list.current;
    const row = active === undefined ? null : document.getElementById(active);
    if (!el || !row) return;
    const jumps = last.current !== rows;
    last.current = rows;
    el.toggleAttribute("data-mark-jumps", jumps);
    el.style.setProperty("--anwyn-mark-top", `${row.offsetTop}px`);
    el.style.setProperty("--anwyn-mark-height", `${row.offsetHeight}px`);
    reveal(el, row);
  }, [list, active, rows]);
}
