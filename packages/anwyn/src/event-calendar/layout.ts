// Everything a view needs to be drawn and moved about in, worked out from the events and the days. Pure.
import type { Item } from "./items";
import { hoursFor, segmentsOf, type Segment } from "./lanes";
import { barsOf, fold, type Bar } from "./spans";
import { hourStops, monthStops, type Stops } from "./stops";
import type { EventCalendarView } from "./types";

/** The shortest an event is drawn (minutes), so that it can be read and pressed. */
const SHORTEST = 25;
/** The rows of a day before "3 more", which takes the last. */
const ROWS = { month: 4, week: 4, day: Infinity };

export interface WeekLayout {
  days: readonly number[];
  shown: readonly Bar[];
  /** How many more each day has. */
  hidden: readonly number[];
  rows: number;
}

export interface HoursLayout extends WeekLayout {
  kind: "hours";
  hours: readonly [number, number];
  segments: readonly Segment[];
  stops: Stops;
}

export interface MonthLayout {
  kind: "month";
  weeks: readonly WeekLayout[];
  stops: Stops;
}

export type Layout = HoursLayout | MonthLayout;

function weekLayout(items: readonly Item[], days: readonly number[], limit: number): WeekLayout {
  const bars = barsOf(items, days);
  const { shown, hidden } = fold(bars, days.length, limit);
  return { days, shown, hidden, rows: Math.min(limit, Math.max(1, ...bars.map((bar) => bar.row + 1))) };
}

export function layoutOf(
  view: EventCalendarView,
  rows: readonly (readonly number[])[],
  items: readonly Item[],
  asked: readonly [number, number],
  empties: boolean,
): Layout {
  if (view === "month") {
    const weeks = rows.map((days) => weekLayout(items, days, ROWS.month));
    return { kind: "month", weeks, stops: monthStops(weeks) };
  }
  const [days] = rows;
  const bars = items.filter((item) => item.bar);
  const strip = weekLayout(bars, days, view === "day" ? ROWS.day : ROWS.week);
  const hours = hoursFor(items, days, asked);
  const segments = segmentsOf(items, days, hours, SHORTEST);
  const stops = hourStops(days, strip.shown, strip.hidden, segments, hours, empties);
  return { ...strip, kind: "hours", hours, segments, stops };
}
