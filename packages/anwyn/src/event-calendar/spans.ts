// Bars across days: the all-day strip, and each week of a month. Pure.
import type { Item } from "./items";

export interface Bar {
  item: Item;
  /** The first and the last column it covers, both included. */
  from: number;
  to: number;
  row: number;
  /** Whether it really begins and ends here, rather than carrying on from or into another week. */
  opens: boolean;
  closes: boolean;
}

/** A row for each item that touches one of `days`: many-day ones first, then by time. */
export function barsOf(items: readonly Item[], days: readonly number[]): Bar[] {
  const found: Bar[] = [];
  for (const item of items) {
    const from = days.findIndex((day) => day >= item.first && day <= item.last);
    // A night that ends in the morning is a line on the day it begins.
    if (from < 0 || (!item.bar && days[from] !== item.first)) continue;
    const to = item.bar ? days.findLastIndex((day) => day >= item.first && day <= item.last) : from;
    found.push({ item, from, to, row: 0, opens: days[from] === item.first, closes: days[to] === item.last });
  }
  found.sort((a, b) => Number(b.item.bar) - Number(a.item.bar) || a.from - b.from || b.to - a.to);
  const taken: number[][] = [];
  for (const bar of found) {
    let row = 0;
    while (taken[row]?.some((column) => column >= bar.from && column <= bar.to)) row++;
    bar.row = row;
    taken[row] ??= [];
    for (let column = bar.from; column <= bar.to; column++) taken[row].push(column);
  }
  return found;
}

export interface Folded {
  shown: Bar[];
  /** For each column, how many are not shown. */
  hidden: number[];
}

/** Leaves out what doesn't fit in `rows`, keeping the last row for "3 more" where something is left out. */
export function fold(bars: readonly Bar[], columns: number, rows: number): Folded {
  const over = Array.from({ length: columns }, (_, column) =>
    bars.some((bar) => bar.row >= rows && bar.from <= column && bar.to >= column),
  );
  const fits = (bar: Bar): boolean =>
    bar.row < rows - 1 || (bar.row === rows - 1 && !over.slice(bar.from, bar.to + 1).includes(true));
  const shown = bars.filter(fits);
  const hidden = over.map(
    (_, column) => bars.filter((bar) => bar.from <= column && bar.to >= column && !shown.includes(bar)).length,
  );
  return { shown, hidden };
}
