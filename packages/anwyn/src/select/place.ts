// Where the list goes, so that one of its rows lies over the button. Pure.
import { clamp } from "../internal/math";

/** The least room between the list and the edge of the window, in CSS pixels. */
const SPARE = 8;

interface Measures {
  view: { width: number; height: number };
  /** The whole list, before any scrolling. */
  list: { width: number; height: number };
  /** The left edge that puts the row's words over the button's. */
  left: number;
  /** The middle of the button, from the top of the window. */
  button: number;
  /** The middle of the row, from the top of the list. */
  row: number;
}

export interface Place {
  left: number;
  top: number;
  height: number;
  /** How far the list is scrolled. */
  scroll: number;
}

/** Row over button, as far as the window allows. A list taller than the window scrolls to get there. */
export function place({ view, list, left, button, row }: Measures): Place {
  const height = Math.min(list.height, Math.max(0, view.height - 2 * SPARE));
  const top = clamp(button - row, SPARE, Math.max(SPARE, view.height - SPARE - height));
  return {
    left: clamp(left, SPARE, Math.max(SPARE, view.width - SPARE - list.width)),
    top,
    height,
    scroll: clamp(top + row - button, 0, list.height - height),
  };
}
