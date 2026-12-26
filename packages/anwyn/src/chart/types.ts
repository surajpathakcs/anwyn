import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

export interface ChartSeries {
  /** The key of this series' number in each row. */
  id: string;
  /** What it's called. */
  name: string;
  /** How this one is drawn, if not as the others: a line over bars, say. Default: the chart's `kind`. */
  kind?: "line" | "area" | "bar";
  /** Draws its line in dashes: what was planned, or how last year went. Default false. */
  dashed?: boolean;
  /** Any CSS colour. Default: one of four from the palette, in order. */
  colour?: string;
}

export interface ChartProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  /** How series are drawn that don't say so themselves. Default "line". */
  kind?: "line" | "area" | "bar";
  /** What the chart shows, for screen readers and the table's caption. */
  label: string;
  data: readonly Readonly<Record<string, string | number>>[];
  /** The key of each row's name along the bottom. */
  x: string;
  series: readonly ChartSeries[];
  /** How numbers are written, as for Intl.NumberFormat. */
  format?: Intl.NumberFormatOptions;
  /** Default "en-US". */
  locale?: string;
  /** The plot's height in pixels at the default font size. Default 240. */
  height?: number;
  /** Roughly how many gridlines. Default 3. */
  yTicks?: number;
  /** Puts areas and bars on top of each other instead of side by side. */
  stacked?: boolean;
  /** The one bar that matters, by its place in `data` or as "last". The others step back. */
  standout?: number | "last";
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
