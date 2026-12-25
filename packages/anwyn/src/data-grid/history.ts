// What was done, for undoing by act. Knows cells and values, and nothing of saving them. Pure.
import type { GridValue } from "./types";
import { same } from "./values";

export interface Done {
  key: string;
  column: string;
  from: GridValue;
  to: GridValue;
}

export interface Entry {
  /** Counts up: a later act has a higher one. */
  id: number;
  /** By cell. */
  cells: Map<string, Done>;
}

/** More than anyone goes back. */
const MOST = 200;

export function createHistory() {
  let count = 0;
  // The last of each is the next to go.
  let undo: Entry[] = [];
  let redo: Entry[] = [];

  return {
    add(cells: Map<string, Done>): Entry {
      const entry = { id: ++count, cells };
      undo = [...undo, entry].slice(-MOST);
      redo = [];
      return entry;
    },
    /** Moves the last entry over and gives it, or null. */
    back(): Entry | null {
      const entry = undo.pop() ?? null;
      if (entry) redo.push(entry);
      return entry;
    },
    on(): Entry | null {
      const entry = redo.pop() ?? null;
      if (entry) undo.push(entry);
      return entry;
    },
    /** Puts an entry whose act came to nothing where it belongs now, in its place among the others. */
    file(entry: Entry, to: "back" | "on"): void {
      undo = undo.filter((one) => one !== entry);
      redo = redo.filter((one) => one !== entry);
      if (entry.cells.size === 0) return;
      if (to === "back") undo = [...undo, entry].sort((a, b) => a.id - b.id);
      else redo = [...redo, entry].sort((a, b) => b.id - a.id);
    },
    /** A value that never came to be: what was changed after it began from `from` instead. */
    mend(after: Entry, cell: string, gone: GridValue, from: GridValue): void {
      const next = [...undo, ...redo]
        .filter((entry) => entry.id > after.id && entry.cells.has(cell))
        .reduce<Entry | null>((first, entry) => (first && first.id < entry.id ? first : entry), null);
      const done = next?.cells.get(cell);
      if (done && same(done.from, gone)) next?.cells.set(cell, { ...done, from });
    },
  };
}
