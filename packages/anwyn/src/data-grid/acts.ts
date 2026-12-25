// What the saving of edits works with, and what it asks of the grid.
import type { Marks } from "./board";
import type { Cell } from "./cell";
import type { Done, Entry, Way } from "./history";
import type { GridChange, GridValue } from "./types";

export interface Aim {
  key: string;
  column: string;
  to: GridValue;
}

export interface Host {
  /** What the app's own row holds. Undefined for a cell that isn't there. */
  base: (key: string, column: string) => GridValue | undefined;
  /** Whether it can be changed, for undoing. */
  open: (key: string, column: string) => boolean;
  send: (changes: readonly GridChange[]) => unknown;
  /** Puts an error into words. */
  why: (error: unknown) => string;
  changed: (marks: Marks) => void;
  /** `away`: a row it belongs to isn't there to show it. */
  refused: (cells: readonly Aim[], reason: string, away: boolean) => void;
  /** Whether leaving the page now would lose something. */
  unsaved: (is: boolean) => void;
}

/** What came of going back or on. */
export interface Trip {
  done: readonly Done[];
  /** Cells left as they are, since something else has been put in them. */
  left: number;
  /** One of its cells can't be reached, so nothing was done, and it stays the next to go. */
  stopped: boolean;
}

export interface Act {
  id: number;
  cells: readonly { id: string; key: string; column: string }[];
  /** What was sent, by cell. */
  sent: Map<string, GridChange>;
  entry: Entry;
  way: Way | "do";
  /** It has taken too long to be waited for. */
  late: boolean;
  timer?: ReturnType<typeof setTimeout>;
}

/** Whether nothing goes before it, in any of its cells. */
export const isFree = (act: Act, cells: ReadonlyMap<string, Cell>, out: ReadonlyMap<number, Act>): boolean =>
  act.cells.every(({ id }) => {
    const cell = cells.get(id);
    const place = cell?.waiting.findIndex((edit) => edit.act === act.id) ?? -1;
    return place < 0 || (place === 0 && (!cell?.sent || out.get(cell.sent.act)?.late === true));
  });

export const isPromise = (answer: unknown): answer is PromiseLike<unknown> =>
  typeof answer === "object" && answer !== null && "then" in answer && typeof answer.then === "function";
