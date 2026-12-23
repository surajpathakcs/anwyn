import type { ComponentPropsWithRef, ReactNode } from "react";

/**
 * How the next page arrives.
 * - "rise": it slides up from underneath while the old page sinks back and dims.
 * - "bend": it slides up while its pictures bend like paper and settle flat, and its headings follow.
 * - "open": it opens out of the link you pressed until it fills the screen.
 * - "diagonal": it's drawn across from a corner, sharpening as it comes.
 * - "sweep": the old page fades, and the new one is wiped in with a soft edge.
 * - "cover": a curved sheet rises with your logo on it, then lifts away.
 * - "scribble": one thick stroke scribbles the page out, then unwinds.
 */
export type PageTransitionKind = "rise" | "bend" | "open" | "diagonal" | "sweep" | "cover" | "scribble";

export interface PageTransitionProps extends ComponentPropsWithRef<"div"> {
  /** The page you're on, from your router: its pathname. A change tells it the new page has arrived. */
  path: string;
  /** Goes to a page, such as your router's `push`. */
  navigate: (href: string) => void;
  /** How pages arrive. A link can have its own, with `data-anwyn-page="open"`, or none, with "none". Default "rise". */
  kind?: PageTransitionKind;
  /** What the "cover" sheet carries. */
  logo?: ReactNode;
  children: ReactNode;
}
