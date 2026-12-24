// The two beds behind the rows: one rests on the current item, a quieter one follows the mouse.
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

/** How far down `root` a row starts. */
function topIn(root: HTMLElement, row: HTMLElement): number {
  let top = 0;
  for (let at: Element | null = row; at instanceof HTMLElement && at !== root; at = at.offsetParent)
    top += at.offsetTop;
  return top;
}

/** The current row, or its folder's while it's out of sight. */
function currentRow(root: HTMLElement, folded: boolean): HTMLElement | null {
  const row = root.querySelector<HTMLElement>('[aria-current="page"]');
  const fold = row?.closest(".anwyn-sidebar-fold");
  if (!row || !fold || (!folded && fold.hasAttribute("data-anwyn-open"))) return row;
  return fold.parentElement?.querySelector<HTMLElement>(".anwyn-sidebar-row") ?? null;
}

function place(root: HTMLElement, name: string, row: HTMLElement | null, still = false): void {
  const bed = root.querySelector<HTMLElement>(`[data-anwyn-bed="${name}"]`);
  if (!bed) return;
  // Appearing isn't a journey: it shows up where it belongs.
  bed.toggleAttribute("data-anwyn-jumps", still || !bed.hasAttribute("data-anwyn-on"));
  bed.toggleAttribute("data-anwyn-on", row !== null);
  if (!row) return;
  bed.style.translate = `0 ${topIn(root, row)}px`;
  bed.style.height = `${row.offsetHeight}px`;
}

/** Returns a function that puts the quiet bed on a row, or with null takes it away. */
export function useMark(
  root: RefObject<HTMLElement | null>,
  folded: boolean,
  open: ReadonlySet<string>,
  current: string,
): (row: HTMLElement | null) => void {
  const was = useRef<string | undefined>(undefined);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    // It glides to another item; when only the rows move, it stays with them.
    const row = currentRow(el, folded);
    place(el, "current", row, was.current === row?.dataset.anwynItem);
    was.current = row?.dataset.anwynItem;
    // In a drawer that is still to open, nothing has a size yet: then the first word counts.
    let first = el.offsetHeight > 0;
    const watch = new ResizeObserver(() => {
      if (!first) place(el, "current", currentRow(el, folded), true);
      first = false;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [root, folded, open, current]);

  return (row) => {
    if (root.current) place(root.current, "pointed", row);
  };
}
