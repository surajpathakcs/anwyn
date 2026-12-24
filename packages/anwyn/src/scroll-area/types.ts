import type { ComponentPropsWithRef, Ref } from "react";
import type { Theme } from "../internal/media";

/**
 * `className`, `style`, `ref` and all other props go to the root `<div>`, which is what you give a size. `onScroll` goes
 * to the element that scrolls.
 */
export interface ScrollAreaProps extends ComponentPropsWithRef<"div"> {
  /** What is in it, for screen readers. It then counts as a region of the page while there is something to scroll. */
  label?: string;
  /** Which way it scrolls. Default "y". */
  axis?: "x" | "y" | "both";
  /** When the bar is there. "auto" is while it scrolls, or with the mouse over the area. Default "auto". */
  bars?: "auto" | "always" | "hidden";
  /** Fades the edges where there is more. Default true. */
  fade?: boolean;
  /** Stays at the end as more arrives, unless the visitor has scrolled back. Default false. */
  stickToEnd?: boolean;
  /** The element that scrolls, for `scrollTo` and the like. */
  viewportRef?: Ref<HTMLDivElement>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
