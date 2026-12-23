import type { ComponentPropsWithRef, ReactNode } from "react";

export interface LiquidProps extends ComponentPropsWithRef<"section"> {
  /** The big words, as wide as the hero. A line break starts a new line. */
  text: string;
  /** The heading they are. Default "h1". */
  as?: "h1" | "h2" | "h3" | "p";
  /** A picture beneath the words, which bends with them. It has to be from your own site, or served with CORS. */
  src?: string;
  /** How far it gives under the pointer: 0 to 2. Default 1. */
  strength?: number;
  /** What lies on top and stays sharp: your navigation, a line of text, a button. */
  children?: ReactNode;
}
