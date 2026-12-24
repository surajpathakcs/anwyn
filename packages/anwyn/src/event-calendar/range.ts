// The days each view shows, and where the arrows take it. Days are counted from 1 January 1970. Pure.
import { addMonths, dayOfSerial, daysInMonth, partsOf, serialOf } from "../internal/days";
import { weekdayOfSerial } from "./stamps";
import type { EventCalendarView } from "./types";

/** How many days the list looks ahead. */
export const AHEAD = 30;
const EVERY = [0, 1, 2, 3, 4, 5, 6];

export interface Week {
  weekStart: number;
  /** The weekdays shown, 0 for Sunday. Never empty. */
  weekdays: readonly number[];
}

export function weekdaysOf(days: readonly number[] | undefined): readonly number[] {
  const known = EVERY.filter((day) => days === undefined || days.includes(day));
  return known.length > 0 ? known : EVERY;
}

const run = (from: number, count: number): number[] => Array.from({ length: count }, (_, i) => from + i);
const weekOf = (day: number, weekStart: number): number => day - ((weekdayOfSerial(day) - weekStart + 7) % 7);

/** The first shown day from `day` on, going `way`. */
export function shownDay(day: number, way: 1 | -1, { weekdays }: Week): number {
  let at = day;
  while (!weekdays.includes(weekdayOfSerial(at))) at += way;
  return at;
}

/** The days a view shows, in rows: a month has one for each week, the others one. */
export function rowsOf(view: EventCalendarView, date: number, week: Week): number[][] {
  const shown = (days: number[]): number[] => days.filter((day) => week.weekdays.includes(weekdayOfSerial(day)));
  if (view === "day") return [[shownDay(date, 1, week)]];
  if (view === "list") return [run(date, AHEAD)];
  if (view === "week") return [shown(run(weekOf(date, week.weekStart), 7))];
  const { year, month, date: ofMonth } = partsOf(dayOfSerial(date));
  const first = date - ofMonth + 1;
  const last = first + daysInMonth(year, month) - 1;
  const rows: number[][] = [];
  for (let day = weekOf(first, week.weekStart); day <= last; day += 7) rows.push(shown(run(day, 7)));
  // Without weekends, a month that begins on one has a first week with none of its days.
  return rows.filter((row) => row[row.length - 1] >= first && row[0] <= last);
}

/** The day to show one page on or back. */
export function turned(view: EventCalendarView, date: number, way: 1 | -1, week: Week): number {
  if (view === "month") return serialOf(addMonths(dayOfSerial(date), way));
  if (view === "week") return date + way * 7;
  if (view === "list") return date + way * AHEAD;
  return shownDay(shownDay(date, 1, week) + way, way, week);
}
