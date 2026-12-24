const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

const canTake = (el: HTMLElement): boolean =>
  !el.closest("[inert], [data-anwyn-leaving]") &&
  (!("checkVisibility" in el) || el.checkVisibility({ visibilityProperty: true }));

/** Of `all`, the first after `root`, or else the last before it. */
const nearest = (root: HTMLElement, all: readonly HTMLElement[]): HTMLElement | undefined =>
  all.find((el) => root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? all.at(-1);

const inside = (area: ParentNode, root: HTMLElement, selector: string): HTMLElement[] =>
  [...area.querySelectorAll<HTMLElement>(selector)].filter((el) => !root.contains(el) && canTake(el));

/** Where the focus goes from a badge that is leaving: another in its row, or else whatever is nearest. */
export function besides(root: HTMLElement): HTMLElement | undefined {
  // Each may be wrapped in a list item, so its row can be a few steps up.
  let row = root.parentElement;
  for (let up = 0; row && up < 3; up++, row = row.parentElement) {
    const found = nearest(root, inside(row, root, ".anwyn-badge-remove"));
    if (found) return found;
  }
  return nearest(root, inside(root.ownerDocument, root, FOCUSABLE));
}
