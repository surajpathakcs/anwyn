import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { Key } from "../internal/key";

export type TableValue = string | number | null;

export interface TableColumn<Row> {
  /** Names the column in `sort`. */
  id: string;
  /** What heads the column, and labels the value on a narrow screen. */
  header: string;
  /** What a cell shows. Default: the value. */
  cell?: (row: Row) => ReactNode;
  /** What the column sorts by. Default: `row[id]`, if it is a string or a number. */
  value?: (row: Row) => TableValue;
  /** Default "start". Use "end" for numbers. */
  align?: "start" | "center" | "end";
  sortable?: boolean;
  /** The width to start with, such as 120 or "30%". */
  width?: number | string;
}

export interface TableSort {
  column: string;
  direction: "asc" | "desc";
}

export interface TableProps<Row> extends Omit<ComponentPropsWithRef<"div">, "children"> {
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  /** A key for each row that stays the same however they are ordered. Text or a number; it comes back as text. */
  keyOf: (row: Row) => Key;
  /** Says what the table is. */
  caption: string;
  /** The order, if you keep track of it yourself. `null` is the order of `rows`. */
  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort | null) => void;
  /** Adds a column of checkboxes. */
  selectable?: boolean;
  /** The chosen rows' keys, if you keep track of them yourself. */
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (keys: string[]) => void;
  /** Buttons for the chosen rows, shown while there are any. */
  actions?: (rows: Row[], clear: () => void) => ReactNode;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  loading?: boolean;
  /** Keeps the headers in view. The height is `--anwyn-table-height`. */
  stickyHeader?: boolean;
  /** Called when a row is pressed. The first cell becomes a button. */
  onRowPress?: (row: Row) => void;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
