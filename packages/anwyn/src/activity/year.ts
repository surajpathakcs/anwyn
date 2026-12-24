// The maths of the grid: its range, weeks, month names, shades and the months that fit. Pure.
import { addDays, addMonths, daysBetween, isDay, partsOf, startOfWeek, type Day } from "../internal/days";
import type { ActivityDay } from "./types";

export type Steps = readonly [number, number, number, number];
export interface Range {
  from: Day;
  to: Day;
}
export interface MonthStart {
  /** The week's column, from 0. */
  column: number;
  /** 1 to 12. */
  month: number;
}

const LONGEST = 3660;

export function countsOf(days: readonly ActivityDay[]): Map<Day, number> {
  const counts = new Map<Day, number>();
  for (const { date, count } of days) {
    if (!isDay(date)) continue;
    counts.set(date, (counts.get(date) ?? 0) + (Number.isFinite(count) && count > 0 ? count : 0));
  }
  return counts;
}

/** The days shown, or null when nothing says which. */
export function rangeOf(counts: ReadonlyMap<Day, number>, from?: string, to?: string): Range | null {
  const first = from && isDay(from) ? from : "";
  let last = to && isDay(to) ? to : "";
  if (!last) {
    for (const day of counts.keys()) if (day > last) last = day;
    if (first && last < first) last = addDays(addMonths(first, 12), -1);
  }
  if (!last) return null;
  let start = first || addDays(addMonths(last, -12), 1) || last;
  if (start > last) start = last;
  if (daysBetween(start, last) >= LONGEST) start = addDays(last, 1 - LONGEST);
  return { from: start, to: last };
}

/** Columns of seven days, with "" outside the range. */
export function weeksOf({ from, to }: Range, weekStart: number): Day[][] {
  const first = startOfWeek(from, weekStart) || from;
  return Array.from({ length: Math.floor(daysBetween(first, to) / 7) + 1 }, (_, week) =>
    Array.from({ length: 7 }, (__, i) => {
      const day = addDays(first, week * 7 + i);
      return day < from || day > to ? "" : day;
    }),
  );
}

/** The column where each month begins, the first one included. */
export function monthStarts(weeks: readonly (readonly Day[])[]): MonthStart[] {
  const starts: MonthStart[] = [];
  weeks.forEach((week, column) => {
    const day = week.find((d) => d && (column === 0 || partsOf(d).date === 1));
    if (day) starts.push({ column, month: partsOf(day).month });
    // The first column may hold two months: the one that begins there wins.
    const begins = column === 0 ? week.find((d) => d && partsOf(d).date === 1) : undefined;
    if (begins && starts.length) starts[0] = { column, month: partsOf(begins).month };
  });
  return starts;
}

/** The starts that get a name: three columns apart, and room for it before the end. */
export function monthNames(starts: readonly MonthStart[], weeks: number): MonthStart[] {
  const named: MonthStart[] = [];
  starts.forEach((start, i) => {
    // A first month cut short gives way to the next.
    if (i === 0 && starts.length > 1 && starts[1].column - start.column < 3) return;
    const before = named.at(-1);
    if (before && start.column - before.column < 3) return;
    if (weeks - start.column >= 2) named.push(start);
  });
  return named;
}

/** The first column shown when the last is just before `end` and `fits` columns have room. */
export function windowStart(starts: readonly number[], end: number, fits: number): number {
  const month = starts.find((column) => column < end && end - column <= fits);
  return month ?? Math.max(0, end - Math.max(1, fits));
}

/** Where the window after the one ending at `end` ends. */
export function laterEnd(starts: readonly number[], end: number, weeks: number, fits: number): number {
  const ends = [...starts, weeks].filter((column) => column > end);
  let found = ends[0] ?? weeks;
  for (const next of ends) if (windowStart(starts, next, fits) <= end) found = next;
  return found;
}

/** The quarters of the counts above 0. */
export function stepsOf(counts: readonly number[]): Steps {
  const some = counts.filter((n) => n > 0).sort((a, b) => a - b);
  if (!some.length) return [1, 2, 3, 4];
  const at = (quarter: number): number => some[Math.floor((some.length * quarter) / 4)];
  return [some[0], at(1), at(2), at(3)];
}

/** 0 for nothing, else 1 to 4. */
export function shadeOf(count: number, steps: Steps): number {
  return count > 0 ? steps.filter((step) => count >= step).length : 0;
}
