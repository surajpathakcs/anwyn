// What may be chosen, and what choosing it does. Pure.
import { addDays, daysBetween, type Day } from "../internal/days";

/** A first and a last day. "" for one that hasn't been chosen. */
export interface DateRange {
  from: Day;
  to: Day;
}

export interface Rules {
  min?: Day;
  max?: Day;
  isUnavailable?: (day: Day) => boolean;
  minNights: number;
  maxNights: number;
}

export const NONE: DateRange = { from: "", to: "" };

export const inBounds = (day: Day, { min, max }: Rules): boolean => !(min && day < min) && !(max && day > max);
export const isTaken = (day: Day, rules: Rules): boolean => rules.isUnavailable?.(day) ?? false;
/** Whether a stay, or a single choice, can start on this day. */
export const canStart = (day: Day, rules: Rules): boolean => inBounds(day, rules) && !isTaken(day, rules);

/**
 * Whether a stay can run from `from` to `to`. Its nights are every day but the last, so it may end on the day
 * somebody else arrives.
 */
export function canSpan(from: Day, to: Day, rules: Rules): boolean {
  const nights = daysBetween(from, to);
  if (nights < rules.minNights || nights > rules.maxNights) return false;
  if (!inBounds(from, rules) || !inBounds(to, rules)) return false;
  if (nights === 0) return !isTaken(from, rules);
  for (let i = 0; i < nights; i++) if (isTaken(addDays(from, i), rules)) return false;
  return true;
}

/** The range after a day is pressed. `last` when it was the last day that was asked for. */
export function pick(range: DateRange, day: Day, rules: Rules, last = false): DateRange {
  const fresh = canStart(day, rules) ? { from: day, to: "" } : range;
  const { from, to } = range;
  if (last && from && to && day !== to && canSpan(from, day, rules)) return { from, to: day };
  if (!from || to) return fresh;
  if (day === from) return canSpan(from, day, rules) ? { from, to: day } : NONE;
  if (day > from) {
    if (canSpan(from, day, rules)) return { from, to: day };
    return daysBetween(from, day) < rules.minNights ? range : fresh;
  }
  // An earlier day turns it round.
  return canSpan(day, from, rules) ? { from: day, to: from } : fresh;
}

/** Whether pressing the day would do anything. `range` is null when single days are chosen. */
export function canPress(range: DateRange | null, day: Day, rules: Rules, last = false): boolean {
  if (!range) return canStart(day, rules);
  return pick(range, day, rules, last) !== range;
}

/** The band to draw: the chosen range, or the one that pressing `pointed` would make. */
export function bandOf(range: DateRange, pointed: Day, rules: Rules): DateRange | null {
  const { from, to } = range;
  if (from && to) return from < to ? range : null;
  if (!from || !pointed || pointed === from) return null;
  const [a, b] = pointed > from ? [from, pointed] : [pointed, from];
  return canSpan(a, b, rules) ? { from: a, to: b } : null;
}

export interface Stretch {
  /** The first and last columns the band covers, 0 to 6. `end` is before `start` when it covers none. */
  start: number;
  end: number;
  /** Whether the band's own end is in this week, to be rounded. */
  opens: boolean;
  closes: boolean;
}

/** Where the band lies in one week of a month grid. */
export function stretchOf(week: readonly Day[], band: DateRange | null): Stretch {
  const days = week.filter(Boolean);
  const inside = (day: Day): boolean => band !== null && day !== "" && day >= band.from && day <= band.to;
  const start = week.findIndex(inside);
  if (start < 0 || !band) {
    // Folded at the side it will grow from.
    const before = band !== null && days[0] > band.to;
    return { start: 0, end: -1, opens: before, closes: before };
  }
  const end = week.findLastIndex(inside);
  return { start, end, opens: week[start] === band.from, closes: week[end] === band.to };
}
