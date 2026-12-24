// The two beds behind the rows: one glides to the chosen row, a quieter one follows the mouse.
import { useRef, type RefObject } from "react";
import { useHighlight } from "../internal/highlight";
import { useIsoLayoutEffect } from "../internal/ref";

/** Returns a function that puts the quiet bed on a row, or with null takes it away. */
export function useMarks(
  root: RefObject<HTMLElement | null>,
  chosen: string | undefined,
  rows: string,
): (row: HTMLElement | null) => void {
  useHighlight(root, chosen, rows);

  // While a folder opens or closes the rows move, and the bed stays with its own.
  useIsoLayoutEffect(() => {
    const el = root.current;
    const list = el?.querySelector('[role="tree"]');
    if (!el || !list || chosen === undefined) return;
    let first = true;
    const watch = new ResizeObserver(() => {
      const row = document.getElementById(chosen);
      if (!first && row) {
        el.setAttribute("data-mark-jumps", "");
        el.style.setProperty("--anwyn-mark-top", `${row.offsetTop}px`);
      }
      first = false;
    });
    watch.observe(list);
    return () => watch.disconnect();
  }, [root, chosen, rows]);

  const shown = useRef<HTMLDivElement | null>(null);
  return (row) => {
    shown.current ??= root.current?.querySelector<HTMLDivElement>(".anwyn-tree-hover") ?? null;
    const bed = shown.current;
    if (!bed) return;
    // Appearing isn't a journey.
    bed.toggleAttribute("data-anwyn-jumps", !bed.hasAttribute("data-anwyn-on"));
    bed.toggleAttribute("data-anwyn-on", row !== null);
    if (!row) return;
    bed.style.translate = `0 ${row.offsetTop}px`;
    bed.style.height = `${row.offsetHeight}px`;
  };
}
