import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** One day and how much was done on it. */
export interface ActivityDay {
  /** As "2026-12-24". */
  date: string;
  /** Anything below 0 counts as 0. A date given twice is added up. */
  count: number;
}

/** Every word the piece says by itself. */
export interface ActivityLabels {
  /** A day's words when there is no `describe`. */
  day: (count: number, date: string) => string;
  /** The total of the range. */
  total: (count: number) => string;
  /** The longest run of days with anything on them. */
  run: (days: number) => string;
  /** The best day, given its words. */
  best: (day: string) => string;
  /** Said when the range has nothing in it. */
  none: string;
  /** The legend's pale end. */
  less: string;
  /** The legend's dark end. */
  more: string;
  /** The button back, where only some months fit. */
  earlier: string;
  /** The button forward. */
  later: string;
}

export interface ActivityProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onSelect"> {
  /** The days with their counts, in any order. Days left out count as 0. */
  days: readonly ActivityDay[];
  /** The first day shown. Default a year before `to`. */
  from?: string;
  /** The last day shown. Default the last day in `days`. No range is longer than ten years. */
  to?: string;
  /** What is counted, as the name of the whole: "Walks in 2026". */
  label: string;
  /** A day in words. Default from `labels.day`. */
  describe?: (day: ActivityDay) => string;
  /** The count from which each of the four shades starts. Default by quarters of the days that have any. */
  steps?: readonly [number, number, number, number];
  /** The first day of the week: 0 is Sunday. Default from the locale. */
  weekStart?: number;
  /** How dates are written. Default the page's `lang`. */
  locale?: string;
  /** Makes each day a link. */
  href?: (day: ActivityDay) => string;
  /** Makes each day a button, or is called as a day's link is followed. */
  onSelect?: (day: ActivityDay) => void;
  /** The line beneath with the total, longest run and best day. Default true. */
  summary?: boolean;
  /** Your own words. */
  labels?: Partial<ActivityLabels>;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
