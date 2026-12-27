import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { Key } from "../internal/key";

/** What a column holds for a row. A date is "2026-12-26", or starts with that. */
export type DataTableValue = string | number | null;

/** One of the things a "choice" filter offers. */
export interface DataTableOption {
  value: string;
  /** Default: the value. */
  label?: string;
}

export interface DataTableColumn<Row> {
  /** Names the column in the view and in what `load` is asked for. */
  id: string;
  /** What heads it, and labels the value on a narrow screen. */
  header: string;
  /** Keeps `header` for screen readers and the list of columns only. For a column of buttons. */
  headerHidden?: boolean;
  /** What a cell shows, on one line. Default: the value. */
  cell?: (row: Row) => ReactNode;
  /** What it's ordered, searched and filtered by. Default: `row[id]`, if it is a string or a number. */
  value?: (row: Row) => DataTableValue;
  /** Default "start". Use "end" for numbers. */
  align?: "start" | "center" | "end";
  /** Default true, except with `headerHidden`. */
  sortable?: boolean;
  /** Lets it be filtered: by some of its values, by words in it, or from one number or day to another. */
  filter?: "choice" | "text" | "number" | "date";
  /** What a "choice" offers. Default: what the rows hold. Needed with `load`. */
  options?: readonly DataTableOption[];
  /** The width to start with, in CSS pixels. Default 160. */
  width?: number;
  /** Whether it can be hidden. Default true, except for the first column. */
  hideable?: boolean;
}

export type DataTableFilter =
  | { kind: "choice"; values: readonly string[] }
  | { kind: "text"; text: string }
  | { kind: "number"; from?: number; to?: number }
  | { kind: "date"; from?: string; to?: string };

export interface DataTableSort {
  column: string;
  direction: "asc" | "desc";
}

/** Everything the reader has set. Plain data, so it can be kept, or put in the address. */
export interface DataTableView {
  search: string;
  /** By the column's id. */
  filters: Readonly<Record<string, DataTableFilter>>;
  /** Null is the order the rows came in. */
  sort: DataTableSort | null;
  /** From 1. */
  page: number;
  /** The ids of the columns that are put away. */
  hidden: readonly string[];
}

/** What `load` is asked for. */
export interface DataTableQuery extends Pick<DataTableView, "search" | "filters" | "sort"> {
  /** How many rows to skip. */
  offset: number;
  /** How many to send. */
  limit: number;
}

/** What `load` answers. */
export interface DataTablePart<Row> {
  rows: readonly Row[];
  /** How many rows match in all, not only these. */
  total: number;
}

/** Every word it shows or says, for translating. */
export interface DataTableLabels {
  /** Default "Search". */
  search: string;
  /** Default "Filter". */
  filter: string;
  /** Default "Columns". */
  columns: string;
  /** Default "Sort by". */
  sortBy: string;
  /** Default "Ascending" and "Descending". */
  ascending: string;
  descending: string;
  /** Names a filter's cross. Default "Remove Room: Loft". */
  remove: (filter: string) => string;
  /** Takes away the search and every filter. Default "Clear all". */
  clear: string;
  /** In a list of choices. Default "Find". */
  find: string;
  /** Default "Contains". */
  contains: string;
  /** Default "From" and "To". */
  from: string;
  to: string;
  /** A filter with only one end. Default "from 100" and "up to 100". */
  least: (value: string) => string;
  most: (value: string) => string;
  /** A filter with both. Default "100 to 200". */
  between: (from: string, to: string) => string;
  /** Choices there's no room to name. Default "Loft and 2 more". */
  others: (first: string, count: number) => string;
  /** Default "1 row" or "4,218 rows". */
  count: (rows: number, written: string) => string;
  /** Default "26 to 50 of 4,218". */
  range: (from: string, to: string, of: string) => string;
  /** Default "3 selected". */
  selected: (count: string) => string;
  /** Default "Select all rows" and "Select Morag Sinclair". */
  selectAll: string;
  select: (name: string) => string;
  /** Default "Page". */
  page: string;
  /** Beside the page. Default "of 169". */
  of: (pages: string) => string;
  /** Default "Previous page" and "Next page". */
  previous: string;
  next: string;
  /** Default "Width of Guest". */
  width: (header: string) => string;
  /** Default "Nothing matches". */
  nothing: string;
  /** Default "Some rows didn't load". */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Loading". */
  loading: string;
}

interface DataTableShared<Row> extends Omit<ComponentPropsWithRef<"div">, "children"> {
  columns: readonly DataTableColumn<Row>[];
  /** A key for each row that stays the same however they are ordered. Text or a number; it comes back as text. */
  keyOf: (row: Row) => Key;
  /** Says what the table is. */
  caption: string;
  /** A search box. Default false. */
  search?: boolean;
  /** Rows to a page. Without it they are one long list, however many, in a box of `--anwyn-data-table-height`. */
  pageSize?: number;
  /** What the reader has set, if you keep track of it yourself. */
  view?: DataTableView;
  /** What to start with. Leave out what you don't need. */
  defaultView?: Partial<DataTableView>;
  /** Called with all of it whenever any of it changes. */
  onViewChange?: (view: DataTableView) => void;
  /** Adds a column of checkboxes. Default false. */
  selectable?: boolean;
  /** The chosen rows' keys, if you keep track of them yourself. */
  selected?: readonly string[];
  /** The keys to start with. Default none. */
  defaultSelected?: readonly string[];
  /** Called with every chosen key when one is added or taken away. */
  onSelectedChange?: (keys: string[]) => void;
  /** Buttons for the chosen rows, shown while there are any. Keys may be of rows on other pages. */
  actions?: (keys: readonly string[], clear: () => void) => ReactNode;
  /** Called when a row is pressed. The first cell becomes a button. */
  onRowPress?: (row: Row) => void;
  /** Your own buttons, at the end of the row of tools. */
  tools?: ReactNode;
  /** Shown when there are no rows at all. Default "Nothing here yet". */
  empty?: ReactNode;
  /** How numbers and days are written, and words ordered. Default "en-US". */
  locale?: string;
  /** Any of the words it shows or says. */
  labels?: Partial<DataTableLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** Every row is in the browser, and the table does the work. */
interface DataTableRows<Row> {
  rows: readonly Row[];
  /** They are still on their way. Default false. */
  loading?: boolean;
  load?: never;
  first?: never;
  version?: never;
}

/** The rows are on a server, which orders, searches and filters them. */
interface DataTableLoad<Row> {
  /** Fetches some of the rows. The signal is aborted when they are no longer wanted. Reject, and it offers another try. */
  load: (query: DataTableQuery, signal: AbortSignal) => Promise<DataTablePart<Row>>;
  /** What `load` would answer first, if you have it already, so the page arrives with rows in it. */
  first?: DataTablePart<Row>;
  /** Change it to fetch everything again, such as after a save. */
  version?: string | number;
  rows?: never;
  loading?: never;
}

export type DataTableProps<Row> = DataTableShared<Row> & (DataTableRows<Row> | DataTableLoad<Row>);
