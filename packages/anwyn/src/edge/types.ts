import type { HTMLAttributes, ReactElement, Ref } from "react";
import type { Theme } from "../internal/media";

/** What the light is like. */
export type EdgeKind = "glint" | "ember" | "tide" | "pointer";

/** When there is any. */
export type EdgeWhen = "always" | "hover" | "busy" | "once";

export interface EdgeProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** One element, such as a card, a field or a button. The light follows its shape, round corners and all. */
  children: ReactElement;
  /**
   * "glint": a light runs round, hot at the front with a tail behind. "ember": the edge smoulders, slowly and
   * unevenly. "tide": light rises from the foot to the top on both sides, and goes out again. "pointer": the part
   * nearest the mouse is lit, or nearest what has the focus. Default "glint".
   */
  kind?: EdgeKind;
  /**
   * "always". "hover": while the pointer is over it or the focus inside. "busy": while the element, or Edge itself, has
   * aria-busy="true"; when that ends the light closes round it once and goes. "once": one time round when it's first
   * seen. Default "always".
   */
  when?: EdgeWhen;
  /** The colour of the light. Any CSS colour. Each kind has its own. */
  colour?: string;
  /** How wide the lit edge is, in whole px. Default 2. */
  width?: number;
  /** How fast it goes. Default 1: a glint runs 240 px in a second, whatever it runs round. */
  pace?: number;
  /** "light", "dark", or "auto" to follow the site, then the system. Default "auto". */
  theme?: Theme;
  /** Ref to the element round yours. */
  ref?: Ref<HTMLDivElement>;
}
