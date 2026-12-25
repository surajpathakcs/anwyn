// All cells that aren't at rest, and the same by row, for drawing.
import type { Aim } from "./acts";
import { isAtRest, REST, type Cell } from "./cell";
import { cellId } from "./values";

export type RowMarks = Readonly<Partial<Record<string, Cell>>>;
/** By row, then by column. A row's own part changes only when something in it does. */
export type Marks = ReadonlyMap<string, RowMarks>;

export function createBoard() {
  let marks: Marks = new Map();
  const cells = new Map<string, Cell>();
  const dirty = new Map<string, Set<string>>();
  /** The rows changed from here, so that their new values aren't taken for news. */
  const ours = new Set<string>();

  return {
    cells: cells as ReadonlyMap<string, Cell>,
    ours,
    change: (key: string, column: string, next: (cell: Cell) => Cell): void => {
      const id = cellId(key, column);
      const before = cells.get(id) ?? REST;
      const cell = next(before);
      if (cell === before) return;
      if (isAtRest(cell)) cells.delete(id);
      else cells.set(id, cell);
      ours.add(key);
      const columns = dirty.get(key);
      if (columns) columns.add(column);
      else dirty.set(key, new Set([column]));
    },
    /** What one act was refused. */
    refusedOf: (act: number): Aim[] =>
      [...marks].flatMap(([key, row]) =>
        Object.entries(row).flatMap(([column, cell]) =>
          cell?.refused?.act === act ? [{ key, column, to: cell.refused.value }] : [],
        ),
      ),
    /** The marks, if any have changed since. */
    draw(): Marks | null {
      if (dirty.size === 0) return null;
      const next = new Map(marks);
      for (const [key, columns] of dirty) {
        const row = new Map(Object.entries(next.get(key) ?? {}));
        for (const column of columns) {
          const cell = cells.get(cellId(key, column));
          if (cell) row.set(column, cell);
          else row.delete(column);
        }
        if (row.size > 0) next.set(key, Object.fromEntries(row));
        else next.delete(key);
      }
      dirty.clear();
      marks = next;
      return marks;
    },
  };
}
