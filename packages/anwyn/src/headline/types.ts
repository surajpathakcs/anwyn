import type { HTMLAttributes, ReactNode, Ref } from "react";

/** Elements Headline can render as. */
export type HeadlineTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div";

/** What arrives one after another. */
export type HeadlineBy = "line" | "word" | "letter";

/** How each piece arrives. */
export type HeadlineEffect = "rise" | "blur" | "ink";

export interface HeadlineProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /**
   * The words. Strings and ordinary elements inside (<em>, links, <br>...) keep working. A component of your own
   * arrives as one word.
   */
  children: ReactNode;
  /** Which element to render. Default "h2". */
  as?: HeadlineTag;
  /**
   * What arrives one after another. A word is never broken between letters. In scripts that join their letters or
   * write without spaces (Arabic, Thai, Chinese and others), "letter" gives words. Default "line".
   */
  by?: HeadlineBy;
  /**
   * "rise" from behind each line's own edge, "blur" into focus, or "ink" from faint to full in the reading
   * direction. Default "rise".
   */
  effect?: HeadlineEffect;
  /** Wait before the first piece, in seconds. Default 0. */
  delay?: number;
  /** Time between one piece and the next, in seconds. Default 0.09 by line, 0.04 by word, 0.018 by letter. */
  stagger?: number;
  /** "view": when its top reaches 85% of the window. "mount": at once. Default "view". */
  when?: "view" | "mount";
  /** With when="view", arrive again each time it comes back from below. Default false. */
  replay?: boolean;
  /** Called when the last piece has arrived. With reduced motion, called once straight away. */
  onArrive?: () => void;
  /** Ref to the rendered element. */
  ref?: Ref<HTMLElement>;
}
