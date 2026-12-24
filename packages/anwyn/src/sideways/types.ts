import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** Props of `Sideways`. */
export interface SidewaysProps extends Omit<ComponentPropsWithRef<"section">, "children"> {
  /** The stops, side by side: each child is one and keeps its own width. */
  children?: ReactNode;
  /** Its name for screen readers. */
  label: string;
  /** The space between stops, as a CSS length. Default "1.5rem". */
  gap?: string;
  /** The room at both ends, as a CSS length. Default "max(1.5rem, (100vw - 72rem) / 2)". */
  pad?: string;
  /** Pixels across for each pixel scrolled down, 0.25 to 4. Default 1. */
  pace?: number;
  /** A hairline beneath that fills on the way. Default true. */
  progress?: boolean;
  /** Stays put above the stops. */
  heading?: ReactNode;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
