import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

export interface StackProps extends ComponentPropsWithRef<"div"> {
  /** Where the first card stops, from the top of the window, as a CSS length. Default "6rem". */
  top?: string;
  /** How much of a covered card's top edge stays in sight, as a CSS length. Default "0.75rem". */
  step?: string;
  /** How far the one beneath goes back at each card, 0.8 to 1. Default 0.94. */
  scale?: number;
  /** The space between cards before they meet, as a CSS length. Default "2rem". */
  gap?: string;
  /** The element around the cards. With "ul" or "ol" each card is a list item. Default "div". */
  as?: "ul" | "ol" | "div";
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
