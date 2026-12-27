import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { Key } from "../internal/key";

/** What a cell holds. A date is "2026-12-24", never a `Date`. */
export type GridValue = string | number | boolean | null;

export type GridKind = "text" | "number" | "date" | "choice" | "check";

export interface GridOption {
  value: string;
  label: string;
}

export interface GridColumn<Row> {
  /** Names the column in each change. */
  id: string;
  /** What heads it. */
  header: string;
  /** What a row holds here. Default: `row[id]`. */
  value?: (row: Row) => GridValue;
  /** How it's typed, pasted, filled and drawn. Default "text". */
  kind?: GridKind;
  /** What a "choice" may be. */
  options?: readonly GridOption[];
  /** Draws the value your way. What's typed and copied stays the plain value. */
  format?: (value: GridValue, row: Row) => ReactNode;
  /** Default true, if there is an `onChange`. */
  editable?: boolean | ((row: Row) => boolean);
  /** Says what's wrong with a value, or nothing. */
  check?: (value: GridValue, row: Row) => string | undefined;
  /** In pixels at the browser's usual text size, and grows with it. Default by kind, 72 to 160. */
  width?: number;
  /** Stays in view sideways. Default true for the first column, false for the others. */
  pinned?: boolean;
  /** Default "end" for numbers, else "start". */
  align?: "start" | "end";
}

export interface GridChange {
  /** The row's key. */
  key: string;
  /** The column's id. */
  column: string;
  from: GridValue;
  to: GridValue;
}

/** What it says, for translating. Numbers and dates come from `locale`. */
export interface DataGridLabels {
  /** Shown with no rows, unless you give `empty`. Default "Nothing here yet". */
  empty: string;
  /** Why something typed or pasted was refused. */
  notNumber: (text: string) => string;
  notDate: (text: string) => string;
  notChoice: (text: string) => string;
  notCheck: (text: string) => string;
  /** Default "This can't be changed". */
  locked: string;
  /** A save that failed, with your error's message. Default "Not saved. No connection". */
  notSaved: (reason: string) => string;
  /** Sends a refused change again. Default "Try again". */
  again: string;
  /** How many cells were refused. Default "2 cells refused". */
  refused: (count: number) => string;
  /** Goes to the next refused cell. Default "Show". */
  show: string;
  /** Default "Dismiss". */
  dismiss: string;
  /** Said as a selection grows. Default "3 rows, 2 columns". */
  selected: (rows: number, columns: number) => string;
  copied: (cells: number) => string;
  pasted: (cells: number) => string;
  filled: (cells: number) => string;
  cleared: (cells: number) => string;
  /** Cells passed over since they can't be changed. Default "4 can't be changed". */
  passed: (cells: number) => string;
  /** What was pasted past the last row or column. Default "3 rows and 1 column didn't fit". */
  lost: (rows: number, columns: number) => string;
  undone: string;
  redone: string;
  /** Why nothing was undone or redone. Default "Nothing done: a cell this changed isn't here now, or is locked". */
  unreachable: string;
  /** Cells an undo left alone, since something else has been put in them. Default "2 cells have changed since, and were left". */
  newer: (cells: number) => string;
  /** The row being typed in was taken away. */
  gone: (text: string) => string;
  /** Said as a column is made wider or narrower. */
  width: (column: string, pixels: number) => string;
  /** The browser kept the clipboard to itself. */
  clipboard: string;
  /** Read with a cell that is on its way. Default "Saving". */
  saving: string;
  /** Names the touch buttons. Default "Selected cells". */
  tools: string;
  edit: string;
  copy: string;
  paste: string;
  clear: string;
  undo: string;
  redo: string;
  /** The keys, read with the grid. */
  help: string;
}

export interface DataGridProps<Row> extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange"> {
  /** Its name for screen readers, such as "Rates by room and month". */
  label: string;
  /** From left to right. Those that are `pinned` come first. */
  columns: readonly GridColumn<Row>[];
  /** In the order you want them. Sorting and filtering are yours. */
  rows: readonly Row[];
  /** A key for each row that stays the same whatever its place. Text or a number; it comes back as text. */
  keyOf: (row: Row) => Key;
  /**
   * Called with every change of one act: a paste is one act, and so is an undo. Put them in `rows`. Return a promise
   * and the cells show that they're saving; if it's rejected they go back and say why. Once it settles your `rows` are
   * shown as they are, so put the changes in them before that. Without it nothing can be edited.
   */
  onChange?: (changes: readonly GridChange[]) => unknown;
  /** Called with the widths of the columns that were changed, in the same pixels as `width`. */
  onWidthsChange?: (widths: Record<string, number>) => void;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** How numbers and dates are written and read, such as "en-GB". Default the page's own language. */
  locale?: string;
  labels?: Partial<DataGridLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
