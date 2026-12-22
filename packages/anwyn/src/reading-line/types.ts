import type { ComponentPropsWithRef, RefObject } from "react";

/**
 * Where you are in a long read. On wide screens, a line down the left with the article's sections
 * beside it: a glowing pixel rides the line as you read, each section's mark lights up as it
 * passes, and the section you're in opens to show its subsections. Below the list, a meter and the
 * minutes left. On narrow screens, and for articles without headings, a slim bar across the top.
 *
 * Reads the h2s (sections) and h3s (subsections) of the article. Import its styles once:
 * `import "anwyn/reading-line.css"`.
 *
 * Root props go to the rail (`<nav>`); the narrow-screen bar is decorative and takes no props.
 */
export interface ReadingLineProps extends Omit<ComponentPropsWithRef<"nav">, "children"> {
  /** The article to follow: a CSS selector or a ref. Defaults to the page's first `article`. */
  target?: string | RefObject<HTMLElement | null>;
  /** Where the reading line sits, in px from the top of the window. A section counts as being read once its heading is above it. Default 100. */
  offset?: number;
  /** Reading speed, for the minutes left. Default 238. */
  wordsPerMinute?: number;
  /** The colours of the pixel, the trail and the meter, from shadow to highlight. Defaults to the rose's: indigo to orange. */
  palette?: readonly string[];
  /** The accessible name of the contents list. Default "Contents". */
  label?: string;
}
