import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface PiePart {
  /** Stays the same when its value changes, so that it grows or shrinks from where it was. */
  id: string;
  name: string;
  /** Nothing below 0. */
  value: number;
  /** Any CSS colour. Default: one of six from the palette, in order. */
  colour?: string;
}

export interface PieProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  /** The parts, in the order they're drawn. The largest first reads best. */
  data: readonly PiePart[];
  /** What it shows, for screen readers and the table's caption. */
  label: string;
  /** A ring, a whole pie, or one bar cut into parts, which is the easiest to compare. Default "donut". */
  kind?: "donut" | "pie" | "bar";
  /** The most parts to draw. The smallest are put together as `other`. Default 6. */
  most?: number;
  /** What the rest are called together. Default "Other". */
  other?: string;
  /** Under the total in the ring. Default "Total". */
  total?: string;
  /** Takes the total's place in the ring. */
  centre?: ReactNode;
  /** How numbers are written, as for Intl.NumberFormat. */
  format?: Intl.NumberFormatOptions;
  /** Default "en-US". */
  locale?: string;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
