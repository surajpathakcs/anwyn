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
  if (!rules.isUnavailable) return true;
  if (nights === 0) return !isTaken(from, rules);
  for (let i = 0; i < nights; i++) if (isTaken(addDays(from, i), rules)) return false;
  return true;
}

/** Which of its days is being asked for. */
export type End = "from" | "to";

/** A first day alone wants its last. Anything else, a finished range too, starts with a first day. */
export const askedOf = ({ from, to }: DateRange): End => (from && !to ? "to" : "from");

/** Whether the shortest range fits from this day, so that no first day is a dead end. */
export const canOpen = (day: Day, rules: Rules): boolean => canSpan(day, addDays(day, rules.minNights), rules);

/**
 * The range after a day is pressed, or null if it can't be. The first press is the first day and the next one, on a
 * later day, the last. An earlier day is a new first day. A press on a finished range starts another.
 */
export function pick(range: DateRange, day: Day, rules: Rules): DateRange | null {
  const { from, to } = range;
  if (askedOf(range) === "to" && day >= from) return canSpan(from, day, rules) ? { from, to: day } : null;
  if (!canOpen(day, rules)) return null;
  // A last day that was typed on its own is kept.
  return { from: day, to: !from && to && canSpan(day, to, rules) ? to : "" };
}

/** Why a day can't be pressed. */
export type Refusal =
  | { why: "early" | "late" | "blocked"; day: Day }
  | { why: "taken" | "same" }
  | { why: "cramped" | "short" | "long"; nights: number };

/** What stands in the way of a day that `pick` refuses, or null when nothing does. */
export function refusalOf(range: DateRange, day: Day, rules: Rules): Refusal | null {
  if (pick(range, day, rules)) return null;
  const { min, max, minNights, maxNights } = rules;
  if (min && day < min) return { why: "early", day: min };
  if (max && day > max) return { why: "late", day: max };
  const { from } = range;
  if (askedOf(range) === "from" || day < from) {
    return isTaken(day, rules) ? { why: "taken" } : { why: "cramped", nights: minNights };
  }
  const nights = daysBetween(from, day);
  if (nights === 0) return { why: "same" };
  if (nights < minNights) return { why: "short", nights };
  for (let i = 0; i < nights; i++) {
    const night = addDays(from, i);
    if (isTaken(night, rules)) return { why: "blocked", day: night };
  }
  return nights > maxNights ? { why: "long", nights } : null;
}

/** The band to draw: the finished range, or the one that pressing `pointed` would finish. */
export function bandOf(range: DateRange, pointed: Day, rules: Rules): DateRange | null {
  const { from, to } = range;
  const band = from && to ? range : pointed ? pick(range, pointed, rules) : null;
  return band && band.from < band.to ? band : null;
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
