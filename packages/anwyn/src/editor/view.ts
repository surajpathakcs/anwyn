// The page that the text is drawn in, and the caret there. No React.
import { draw } from "./draw";
import { isSame, within, type Selection, type State } from "./model";
import { boxAt, select, selectionIn } from "./page";
import { reveal } from "./reveal";

/** How much of the window our own tools cover. */
type Cover = () => { over: number; under: number };

/** `isBusy`: the browser is writing, and mustn't be disturbed. */
export function viewOf(state: () => State, isBusy: () => boolean) {
  let root: HTMLElement | null = null;
  let cover: Cover = () => ({ over: 0, under: 0 });
  const isHere = (): boolean => root !== null && root === document.activeElement;
  const show = (): void => {
    if (!root || isBusy()) return;
    draw(root, state().doc);
    if (isHere()) select(root, state().sel);
  };
  return {
    root: () => root,
    attach: (el: HTMLElement | null, covered = cover): void => {
      root = el;
      cover = covered;
      show();
    },
    show,
    focus: (): void => {
      root?.focus({ preventScroll: true });
      show();
    },
    reveal: (): void => {
      if (root && isHere() && !isBusy()) reveal(root, boxAt(root, state().sel.focus), cover());
    },
    /** Where the browser has the caret, if that's somewhere else. */
    moved: (isLocked: boolean): Selection | null => {
      // While a tool has the focus, a selection that slips as the text is drawn again is nobody's wish.
      const found = root && !isBusy() && (isHere() || isLocked) ? selectionIn(root) : null;
      const { doc, sel } = state();
      if (!found || (isSame(found.anchor, sel.anchor) && isSame(found.focus, sel.focus))) return null;
      return { anchor: within(doc, found.anchor), focus: within(doc, found.focus) };
    },
  };
}
