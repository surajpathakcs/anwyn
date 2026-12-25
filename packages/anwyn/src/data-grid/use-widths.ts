// How wide the columns are, once someone has pulled them.
import { useState } from "react";
import { LEAST, MOST } from "./columns";
import { rectOf, type Range } from "./range";
import type { DataGridProps } from "./types";
import type { Grid } from "./use-grid";

export type Widths = ReturnType<typeof useWidths>;

/** One press of a key, in pixels. */
const STEP = 16;

export function useWidths<Row>(grid: Grid<Row>, onWidthsChange: DataGridProps<Row>["onWidthsChange"]) {
  const { now, scroller, setSaid } = grid;
  const [widths, setWidths] = useState<Readonly<Record<string, number>>>({});

  const hold = (width: number): number => Math.round(Math.min(MOST, Math.max(LEAST, width)));
  /** A pixel on the screen, in pixels at the usual text size. */
  const unit = (): number => 16 / (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  const head = (col: number): HTMLElement | null =>
    scroller.current?.querySelector<HTMLElement>(`[data-head="${col}"]`) ?? null;
  const sizeOf = (col: number): number => (head(col)?.getBoundingClientRect().width ?? 0) * unit();

  const set = (cols: readonly number[], to: (col: number) => number, done: boolean): void => {
    const { columns, say } = now.current;
    const next = { ...widths, ...Object.fromEntries(cols.map((col) => [columns[col].id, hold(to(col))])) };
    setWidths(next);
    if (!done) return;
    onWidthsChange?.(next);
    const { id, header } = columns[cols[cols.length - 1]];
    setSaid({ text: say.width(header, next[id]), loud: false });
  };
  const chosen = (range: Range): number[] => {
    const { left, right } = rectOf(range);
    return Array.from({ length: right - left + 1 }, (_, i) => left + i);
  };

  /** Wide enough for all that's drawn of it. */
  const natural = (col: number): number => {
    const texts = scroller.current?.querySelectorAll<HTMLElement>(`[data-head="${col}"], [data-col="${col}"]`) ?? [];
    let most = 0;
    for (const cell of texts) {
      const text = cell.querySelector(".anwyn-grid-text");
      if (!text) continue;
      const inner = document.createRange();
      inner.selectNodeContents(text);
      const style = getComputedStyle(cell);
      const sides = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      most = Math.max(most, inner.getBoundingClientRect().width + sides + 3);
    }
    return most * unit();
  };

  return {
    widths,
    sizeOf,
    unit,
    drag: (col: number, width: number, done: boolean) => set([col], () => width, done),
    nudge: (range: Range, by: number) => set(chosen(range), (col) => sizeOf(col) + by * STEP, true),
    fit: (range: Range) => set(chosen(range), natural, true),
  };
}
