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

export type Way = "undo" | "redo";

/** What it takes to go back or on over an entry. A cell that has been given something else since is let go of. */
export function turned(
  entry: Entry,
  way: Way,
  shown: (key: string, column: string) => GridValue | undefined,
): { made: Map<string, Done>; left: number } {
  const made = new Map<string, Done>();
  let left = 0;
  for (const [id, { key, column, ...done }] of [...entry.cells]) {
    const [from, to] = way === "undo" ? [done.to, done.from] : [done.from, done.to];
    const now = shown(key, column) ?? null;
    if (same(now, to)) continue;
    if (same(now, from)) made.set(id, { key, column, from: now, to });
    else {
      left++;
      entry.cells.delete(id);
    }
  }
  return { made, left };
}

/** The app put in something of its own, such as a rounded price: that's what the act came to. */
export function cameTo(entry: Entry, way: Way | "do", id: string, held: GridValue | undefined): void {
  const done = entry.cells.get(id);
  if (!done || held === undefined) return;
  const [now, before] = way === "undo" ? (["from", "to"] as const) : (["to", "from"] as const);
  if (!same(held, done[before])) entry.cells.set(id, { ...done, [now]: held });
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
    /** The next to go that way, left where it is. */
    next: (way: Way): Entry | null => (way === "undo" ? undo : redo).at(-1) ?? null,
    /** Puts an entry where it belongs now, in its place among the others. */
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
