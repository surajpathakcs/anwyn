// What's known of one cell besides the app's own row: what's on its way, what waits behind it, and what was refused.
// The app's row is what's true. Only an edit that's on its way, or waits, is shown in its place. Pure.
import type { GridValue } from "./types";
import { same } from "./values";

export interface Edit {
  /** The act it's part of. */
  act: number;
  from: GridValue;
  to: GridValue;
}

/** A value that didn't go in, kept so that nothing typed is lost. */
export interface Refusal {
  value: GridValue;
  /** As it was typed, if it couldn't be read. */
  text?: string;
  reason: string;
  /** The act it was sent with, if it was. */
  act?: number;
}

export interface Cell {
  /** At most one: when the next is sent, whatever becomes of this no longer matters here. */
  sent?: Edit;
  /** In the order they were made. */
  waiting: readonly Edit[];
  refused?: Refusal;
}

export const REST: Cell = { waiting: [] };

const last = (cell: Cell | undefined): Edit | undefined => cell?.waiting.at(-1) ?? cell?.sent;
export const isSaving = (cell: Cell | undefined): boolean => last(cell) !== undefined;
export const isAtRest = (cell: Cell): boolean => !isSaving(cell) && !cell.refused;

/** What a cell shows, and what's copied from it. `held` is what the app's row holds. */
export function shownIn<Held extends GridValue | undefined>(cell: Cell | undefined, held: Held): GridValue | Held {
  const edit = last(cell);
  return edit ? edit.to : held;
}

export const edited = ({ sent, waiting }: Cell, edit: Edit): Cell => ({ sent, waiting: [...waiting, edit] });

/** The first that waits is sent. */
export const launched = ({ waiting: [sent, ...waiting], refused }: Cell): Cell => ({ sent, waiting, refused });

/** An act was saved: from here on the app's row speaks for itself. An act that has been overtaken changes nothing. */
export const saved = (cell: Cell, act: number): Cell =>
  cell.sent?.act === act ? { waiting: cell.waiting, refused: cell.refused } : cell;

/** An act was refused. `held` is undefined while the row is away. */
export function turnedDown(cell: Cell, act: number, reason: string, held: GridValue | undefined): Cell {
  const { sent, waiting } = cell;
  if (sent?.act !== act) return cell;
  if (waiting.length === 0) return { waiting, refused: { value: sent.to, reason, act } };
  // What was made since is what counts, and begins from what's true. If it only took this back, there's nothing to send.
  let from = held === undefined ? sent.from : held;
  const left: Edit[] = [];
  for (const edit of waiting) {
    if (!same(from, edit.to)) left.push({ ...edit, from });
    from = edit.to;
  }
  return { waiting: left };
}
