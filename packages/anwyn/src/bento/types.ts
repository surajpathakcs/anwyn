import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface BentoProps extends ComponentPropsWithRef<"ul"> {
  /** `BentoCard`s, in reading order. Gaps are filled where a smaller card fits. */
  children: ReactNode;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** How many cells a card takes: one, two across, two down, or two by two. */
export type BentoCardSize = "small" | "wide" | "tall" | "large";

export interface BentoCardProps extends Omit<ComponentPropsWithRef<"li">, "title"> {
  /** The card's heading. */
  title: string;
  /** A line under the heading. */
  text?: ReactNode;
  /** What fills the card: a picture, a chart, another piece. */
  children?: ReactNode;
  /** How much room it takes. Default "small". */
  size?: BentoCardSize;
  /** Put the words over the picture, in white, with a shade beneath them. */
  over?: boolean;
  /** More to read. Giving it lets the card open to fill the screen. */
  detail?: ReactNode;
  /** The close button's name for screen readers. Default "Close". */
  closeLabel?: string;
}
