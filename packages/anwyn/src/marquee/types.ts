import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface MarqueeLabels {
  /** The button's name while it moves. Default "Pause". */
  pause?: string;
  /** The button's name once paused. Default "Play". */
  play?: string;
}

export interface MarqueeProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What goes round. It's shown again and again as often as the width needs. */
  children: ReactNode;
  /** Its name for screen readers, such as "Our partners". */
  label: string;
  /** How fast it goes, in CSS pixels a second. A negative speed goes the other way. Default 40. */
  speed?: number;
  /** The space between things. A number is in CSS pixels. Default 3em. */
  gap?: number | string;
  /** Whether it leans when it's thrown or the page scrolls. Default true. */
  lean?: boolean;
  /** Whether it comes to rest under the mouse. Default true. */
  pauseOnHover?: boolean;
  /** Whether its ends are soft. Default true. */
  fade?: boolean;
  /** A "column" goes up and down, and needs a height. Default "row". */
  direction?: "row" | "column";
  /** The pause button's names. */
  labels?: MarqueeLabels;
  /** Which palette the button uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
