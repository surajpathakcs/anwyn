// Filling by the corner. What's filled, and from what, is held by name: rows may come and go under the pointer.
import { useState, type PointerEvent } from "react";
import { edgeFrom, rectOf, runOf, type Rect } from "./range";
import type { Drag } from "./use-drag";
import type { Grid } from "./use-grid";
import type { Verbs } from "./use-verbs";
import { isEmpty } from "./values";

interface Held {
  rows: readonly string[];
  cols: readonly string[];
}

export function useFill<Row>(grid: Grid<Row>, verbs: Verbs, drag: Drag) {
  const { now, current } = grid;
  const [filling, setFilling] = useState<Held | null>(null);

  const hold = ({ top, bottom, left, right }: Rect): Held => ({
    rows: now.current.places.keys.slice(top, bottom + 1),
    cols: now.current.columns.slice(left, right + 1).map((column) => column.id),
  });
  /** Where that is now. Null if it isn't the same block any more. */
  const placeOf = (held: Held | null, { places, columns }: Pick<Grid<Row>, "places" | "columns">): Rect | null => {
    const rows = held && runOf(held.rows, places.index);
    const cols = held && runOf(held.cols, new Map(columns.map((column, i) => [column.id, i])));
    return rows && cols ? { top: rows[0], bottom: rows[1], left: cols[0], right: cols[1] } : null;
  };

  const byDrag = (event: PointerEvent): void => {
    const source = hold(rectOf(current()));
    let target: Held | null = null;
    drag(
      event,
      (row, col) => {
        const from = placeOf(source, now.current);
        const down = from ? Math.max(from.top - row, row - from.bottom, 0) : 0;
        const across = from ? Math.max(from.left - col, col - from.right, 0) : 0;
        // Columns are wider than rows are tall, so one of them is as far as three.
        const to =
          !from || (down === 0 && across === 0)
            ? null
            : down >= across * 3
              ? { ...from, top: Math.min(from.top, row), bottom: Math.max(from.bottom, row) }
              : { ...from, left: Math.min(from.left, col), right: Math.max(from.right, col) };
        target = to && hold(to);
        setFilling(target);
      },
      (kept) => {
        setFilling(null);
        const [from, to] = [placeOf(source, now.current), placeOf(target, now.current)];
        if (kept && from && to) verbs.fill(from, to);
      },
    );
  };

  /** As far down as the column beside it goes. */
  const toEnd = (): void => {
    const rect = rectOf(current());
    const { rows, columns } = now.current;
    const beside = rect.left > 0 ? rect.left - 1 : rect.right + 1;
    const filled = (row: number): boolean => !isEmpty(grid.valueAt(row, beside));
    if (beside >= columns.length || rect.bottom + 1 >= rows.length || !filled(rect.bottom + 1)) return;
    verbs.fill(rect, { ...rect, bottom: edgeFrom(rect.bottom + 1, 1, rows.length, filled) });
  };

  return { byDrag, toEnd, filling: placeOf(filling, grid) };
}
