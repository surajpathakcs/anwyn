// The order of the rows. Pure.
import type { TableColumn, TableSort, TableValue } from "./types";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

const missing = (value: TableValue): value is null => value === null || Number.isNaN(value);

export function valueIn<Row>(column: TableColumn<Row>, row: Row): TableValue {
  if (column.value) return column.value(row);
  const field = (row as Record<string, unknown>)[column.id];
  return typeof field === "string" || typeof field === "number" ? field : null;
}

/** Numbers by size and words by the reader's alphabet. Nothing comes last, whichever way round. */
export function compare(a: TableValue, b: TableValue, direction: TableSort["direction"]): number {
  if (missing(a) || missing(b)) return Number(missing(a)) - Number(missing(b));
  const way = direction === "asc" ? 1 : -1;
  if (typeof a === "number" && typeof b === "number") return way * (a - b);
  return way * collator.compare(String(a), String(b));
}

export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly TableColumn<Row>[],
  sort: TableSort | null,
): readonly Row[] {
  const column = columns.find((c) => c.id === sort?.column);
  if (!sort || !column) return rows;
  return [...rows].sort((a, b) => compare(valueIn(column, a), valueIn(column, b), sort.direction));
}

/** Up, then down, then back to how the rows came. */
export function nextSort(sort: TableSort | null, column: string): TableSort | null {
  if (sort?.column !== column) return { column, direction: "asc" };
  return sort.direction === "asc" ? { column, direction: "desc" } : null;
}
