import type { ComponentPropsWithRef } from "react";

/**
 * A rose drawn from one equation, as a grid of small squares. It blooms from a bud when it comes
 * into view, turns slowly and leans toward the pointer; squares near the pointer blow off like
 * dust. Drag it to turn it; click it and it withers, drops its petals and grows back.
 *
 * Decorative: hidden from screen readers. Sized by its container: it fills the width it's given,
 * at a 3 : 4 aspect ratio unless you set a height.
 */
export interface RoseProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Which palette to draw with. "auto" follows your site's own switch, or else the visitor's system setting. Pass your own site theme here if it has a toggle. Default "auto". */
  theme?: "light" | "dark" | "auto";
  /**
   * What a swipe on the rose does on touch screens. "scroll": an up or down swipe scrolls the page and a
   * sideways one turns the rose. "turn": every swipe turns the rose, and the page doesn't scroll from it.
   * Default "scroll".
   */
  touch?: "scroll" | "turn";
  /** Its colours, from shadow to highlight, as #rrggbb. Used in both themes. Defaults to a garden rose: wine through dusty pink to peach, with a cream highlight in dark mode. */
  palette?: readonly string[];
}
