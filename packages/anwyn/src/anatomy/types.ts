import type { CSSProperties, ReactElement } from "react";
import type { Theme } from "../internal/media";

export interface AnatomyProps {
  /**
   * The one element to measure. Anatomy attaches a ref to it and renders nothing around it, so your
   * layout and your selectors are untouched. It must be a DOM element, or a component that passes
   * `ref` on to its root element.
   */
  children: ReactElement;
  /**
   * When the drawing shows. "hover": while the pointer is over the element or keyboard focus is inside it.
   * "always": whenever the element is on screen. Default "hover".
   */
  show?: "hover" | "always";
  /** Whether the drawing shows. Give it to control the drawing yourself (with `onOpenChange`); `show` then only decides when `onOpenChange` is called. */
  open?: boolean;
  /** Called when hovering or focusing asks to show (true) or hide (false) the drawing. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How much to draw. 0: the element only (size, padding, handles). 1: also the outlines of its child
   * elements and the gaps between them. Descendants marked with `data-anwyn-measure` are always drawn. Default 1.
   */
  depth?: 0 | 1;
  /** Units for the numbers. "px": CSS pixels. "rem": CSS pixels divided by the root font size. Default "px". */
  unit?: "px" | "rem";
  /** The name at the start of the note line. Default: the element's tag name, such as "button". */
  name?: string;
  /** Whether to write the note line under the element (name, size, padding, layout, gap, unit). Default true. */
  note?: boolean;
  /** Which palette the drawing uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Class names for the drawing's root. Use it to set `--anwyn-an-*` variables. */
  className?: string;
  /** Inline style for the drawing's root. Use it to set `--anwyn-an-*` variables. */
  style?: CSSProperties;
  /**
   * Where the drawing is mounted. Default `document.body`. Pass the dialog or popover element when the
   * measured element is inside a modal `<dialog>` or a popover, which sit above the rest of the page.
   */
  container?: Element | null;
}
