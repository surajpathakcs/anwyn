// What the line beneath says: the total, the longest run and the best day. Pure.
import { daysBetween, type Day } from "../internal/days";
import type { ActivityDay } from "./types";
import type { Range } from "./year";

export interface Summed {
  total: number;
  run: number;
  /** The earliest of the best, or null when there is nothing. */
  best: ActivityDay | null;
}

export function summarise(counts: ReadonlyMap<Day, number>, { from, to }: Range): Summed {
  const days = [...counts].filter(([date, count]) => count > 0 && date >= from && date <= to);
  days.sort(([a], [b]) => (a < b ? -1 : 1));
  let total = 0;
  let run = 0;
  let going = 0;
  let before = "";
  let best: ActivityDay | null = null;
  for (const [date, count] of days) {
    total += count;
    going = before && daysBetween(before, date) === 1 ? going + 1 : 1;
    run = Math.max(run, going);
    before = date;
    if (!best || count > best.count) best = { date, count };
  }
  // Fractions, such as miles, are added without their dust.
  return { total: Math.round(total * 100) / 100, run, best };
}
