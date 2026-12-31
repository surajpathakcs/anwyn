// What the rows hold, in what order, and which of them match. Pure, and quick with a hundred thousand.
import type { DataTableColumn, DataTableFilter, DataTableSort, DataTableValue, DataTableView } from "./types";

export function valueIn<Row>(column: DataTableColumn<Row>, row: Row): DataTableValue {
  if (column.value) return column.value(row);
  const field = (row as Record<string, unknown>)[column.id];
  return typeof field === "string" || typeof field === "number" ? field : null;
}

const missing = (value: DataTableValue): value is null => value === null || value === "" || Number.isNaN(value);

/**
 * The rows in order: numbers by size, words by the reader's alphabet, nothing last whichever way round. Each different
 * word is compared once and then goes by its place, since comparing words is what takes the time.
 */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly DataTableColumn<Row>[],
  sort: DataTableSort | null,
  locale: string,
): readonly Row[] {
  const column = columns.find(({ id }) => id === sort?.column);
  if (!sort || !column) return rows;
  const values = rows.map((row) => valueIn(column, row));
  const areNumbers = values.every((value) => missing(value) || typeof value === "number");
  let places: Map<string, number> | null = null;
  if (!areNumbers) {
    const words = [...new Set(values.filter((value) => !missing(value)).map(String))];
    const { compare } = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    words.sort(compare);
    // Words that count as the same share a place, so their rows stay as they came.
    let place = 0;
    places = new Map(words.map((word, i) => [word, i > 0 && compare(words[i - 1], word) === 0 ? place : (place = i)]));
  }
  const way = sort.direction === "asc" ? 1 : -1;
  const weights = Float64Array.from(values, (value) =>
    missing(value) ? Infinity : way * (places ? (places.get(String(value)) ?? 0) : Number(value)),
  );
  return Array.from(rows.keys())
    .sort((a, b) => (weights[a] === weights[b] ? a - b : weights[a] < weights[b] ? -1 : 1))
    .map((i) => rows[i]);
}

/** Up, then down, then back to how the rows came. */
export function nextSort(sort: DataTableSort | null, column: string): DataTableSort | null {
  if (sort?.column !== column) return { column, direction: "asc" };
  return sort.direction === "asc" ? { column, direction: "desc" } : null;
}

const PLAIN = /^[\x20-\x7e]*$/;
/** Without capitals or accents. */
export function plain(text: string): string {
  const small = text.toLowerCase();
  return PLAIN.test(small) ? small : small.normalize("NFKD").replace(/\p{M}/gu, "");
}

/** All that can be searched for in each row. */
export function indexOf<Row>(rows: readonly Row[], columns: readonly DataTableColumn<Row>[]): ReadonlyMap<Row, string> {
  return new Map(
    rows.map((row) => [row, columns.map((column) => plain(String(valueIn(column, row) ?? ""))).join("\n")]),
  );
}

function matches(value: DataTableValue, filter: DataTableFilter, words: readonly string[]): boolean {
  if (missing(value)) return false;
  if (filter.kind === "choice") return filter.values.includes(String(value));
  if (filter.kind === "text") {
    const text = plain(String(value));
    return words.every((word) => text.includes(word));
  }
  if (filter.kind === "number") {
    const number = Number(value);
    return number >= (filter.from ?? -Infinity) && number <= (filter.to ?? Infinity);
  }
  const day = String(value).slice(0, 10);
  return (!filter.from || day >= filter.from) && (!filter.to || day <= filter.to);
}

export const wordsOf = (text: string): string[] => plain(text).split(/\s+/).filter(Boolean);

/** The rows that have every searched word and pass every filter, in the order they were in. */
export function findRows<Row>(
  rows: readonly Row[],
  columns: readonly DataTableColumn<Row>[],
  { search, filters }: Pick<DataTableView, "search" | "filters">,
  index: () => ReadonlyMap<Row, string>,
): readonly Row[] {
  const words = wordsOf(search);
  const tests = columns.flatMap((column) => {
    const filter = filters[column.id] as DataTableFilter | undefined;
    return filter ? [{ column, filter, words: filter.kind === "text" ? wordsOf(filter.text) : [] }] : [];
  });
  if (words.length === 0 && tests.length === 0) return rows;
  const texts = words.length > 0 ? index() : null;
  return rows.filter(
    (row) =>
      tests.every((test) => matches(valueIn(test.column, row), test.filter, test.words)) &&
      (!texts || words.every((word) => texts.get(row)?.includes(word))),
  );
}

export interface Choice {
  value: string;
  label: string;
  /** How many rows have it, if that's known. */
  count?: number;
}

/** What a column's choices are, with how many of `rows` have each. Your own options keep their order. */
export function choicesOf<Row>(column: DataTableColumn<Row>, rows: readonly Row[] | null, locale: string): Choice[] {
  const given = column.options?.map(({ value, label = value }) => ({ value, label }));
  if (!rows) return given ?? [];
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = valueIn(column, row);
    if (!missing(value)) counts.set(String(value), (counts.get(String(value)) ?? 0) + 1);
  }
  const { compare } = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const list = given ?? [...counts.keys()].sort(compare).map((value) => ({ value, label: value }));
  return list.map((choice) => ({ ...choice, count: counts.get(choice.value) ?? 0 }));
}

/** Whether it holds anything back. One that doesn't is no filter. */
export function isSet(filter: DataTableFilter): boolean {
  if (filter.kind === "choice") return filter.values.length > 0;
  if (filter.kind === "text") return filter.text.trim() !== "";
  return filter.from !== undefined || filter.to !== undefined;
}
