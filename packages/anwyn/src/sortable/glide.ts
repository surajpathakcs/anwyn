// Glides rows from where they were to where they are. No React.
import { prefersReducedMotion } from "../internal/media";

const GLIDE = "anwyn-sortable-glide";
/** How rows glide home, and the list with them. */
export const SETTLE: KeyframeAnimationOptions = {
  id: GLIDE,
  duration: 460,
  easing: "cubic-bezier(0.25, 1.15, 0.35, 1)",
};

const keyOfRow = (row: HTMLElement): string => row.dataset.key ?? "";
export const rowsOf = (list: HTMLElement): HTMLElement[] =>
  Array.from(list.children).filter((row): row is HTMLElement => row instanceof HTMLElement);

/** Where the rows lie, by key, from the top of the list, without any movement they're in the middle of. */
export const layoutOf = (list: HTMLElement): Map<string, number> =>
  new Map(rowsOf(list).map((row) => [keyOfRow(row), row.offsetTop]));

/** How far a row is drawn from where it lies: on its way somewhere, or in someone's hand. */
const drift = (list: HTMLElement, row: HTMLElement): number =>
  row.getBoundingClientRect().top - list.getBoundingClientRect().top - (row.offsetTop - list.offsetTop);

/** Where the rows are drawn at this moment. */
export const drawnAt = (list: HTMLElement): Map<string, number> =>
  new Map(rowsOf(list).map((row) => [keyOfRow(row), row.offsetTop + drift(list, row)]));

/** Glides each row from its place in `before`. Rows that weren't there fade in. */
export function glide(list: HTMLElement, before: ReadonlyMap<string, number>): void {
  if (prefersReducedMotion()) return;
  for (const row of rowsOf(list)) {
    const from = before.get(keyOfRow(row));
    if (from === undefined) {
      row.animate(
        { opacity: [0, 1], scale: ["0.96", "1"] },
        { duration: 360, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
      continue;
    }
    const by = from - row.offsetTop;
    for (const animation of row.getAnimations()) if (animation.id === GLIDE) animation.cancel();
    if (Math.abs(by) > 0.5) row.animate({ translate: [`0px ${by}px`, "0px 0px"] }, SETTLE);
  }
}

/** Leaves a copy of a row behind to fade out, since the row itself is about to go. */
export function fadeAway(list: HTMLElement, row: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const ghost = row.cloneNode(true) as HTMLElement;
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.cssText = `position:absolute;pointer-events:none;left:${row.offsetLeft}px;top:${row.offsetTop}px;width:${row.offsetWidth}px`;
  // Beside the list, not in it: the list's children are React's.
  list.after(ghost);
  void ghost
    .animate(
      { opacity: [1, 0], scale: ["1", "0.94"], filter: ["none", "blur(6px)"] },
      { duration: 260, easing: "ease-out" },
    )
    .finished.finally(() => ghost.remove());
}
