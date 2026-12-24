// Which weeks are on show: all of them in a scroller that starts at the latest,
// or, where it's narrow, the last whole months that fit, with a way back. No React.
import { laterEnd, windowStart } from "./year";

export interface Shelf {
  /** The range changed: show its latest days again. */
  reset(): void;
  /** One window back (-1) or forward (1). */
  page(way: -1 | 1): void;
  dispose(): void;
}

/** Narrower than this many em, whole months only. */
const NARROW = 30;

export function createShelf(root: HTMLElement, scroller: HTMLElement): Shelf {
  let end: number | null = null;
  let start = 0;
  let fits = 0;
  let narrow = false;
  let placed = false;

  const columns = (): HTMLElement[] => [...scroller.querySelectorAll<HTMLElement>("[data-anwyn-week]")];
  const months = (): number[] => columns().flatMap((column, i) => ("anwynMonth" in column.dataset ? [i] : []));
  const button = (way: string, off: boolean): void => {
    root.querySelector(`[data-anwyn-page="${way}"]`)?.setAttribute("aria-disabled", String(off));
  };

  const lay = (): void => {
    const table = scroller.firstElementChild;
    const weeks = columns().length;
    const width = root.clientWidth;
    const pitch = table && weeks ? table.getBoundingClientRect().width / weeks : 0;
    if (!pitch || !width) return;
    const style = getComputedStyle(root);
    const sign = style.direction === "rtl" ? -1 : 1;
    const was = narrow;
    narrow = width < NARROW * (parseFloat(style.fontSize) || 16);
    root.toggleAttribute("data-anwyn-narrow", narrow);
    if (narrow) {
      const side = root.querySelector<HTMLElement>(".anwyn-activity-side")?.offsetWidth ?? 0;
      fits = Math.max(1, Math.floor((width - side) / pitch + 0.01));
      const last = Math.min(end ?? weeks, weeks);
      start = windowStart(months(), last, fits);
      scroller.style.width = `${(last - start) * pitch}px`;
      scroller.scrollLeft = sign * start * pitch;
      button("earlier", start === 0);
      button("later", last === weeks);
    } else {
      scroller.style.width = "";
      if (!placed || was) scroller.scrollLeft = sign * scroller.scrollWidth;
    }
    placed = true;
  };

  const page = (way: -1 | 1): void => {
    if (!narrow) return;
    const weeks = columns().length;
    const last = end ?? weeks;
    if (way === 1) end = laterEnd(months(), last, weeks, fits);
    else if (start > 0) end = start;
    lay();
  };

  // A day reached by key may be outside the window.
  const reveal = (event: FocusEvent): void => {
    const cell = event.target instanceof Element ? event.target.closest("td") : null;
    if (!narrow || !cell) return;
    const column = cell.cellIndex - 1;
    const weeks = columns().length;
    // Counted, so that a window that will not move cannot hold us here.
    for (let i = 0; i < weeks && column < start; i++) page(-1);
    for (let i = 0; i < weeks && column >= (end ?? weeks); i++) page(1);
    lay();
  };

  scroller.addEventListener("focusin", reveal);
  const watch = new ResizeObserver(lay);
  watch.observe(root);
  lay();

  return {
    reset() {
      end = null;
      placed = false;
      lay();
    },
    page,
    dispose() {
      watch.disconnect();
      scroller.removeEventListener("focusin", reveal);
      scroller.style.width = "";
    },
  };
}
