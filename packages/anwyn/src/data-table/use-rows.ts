// Rows that are all in the browser: ordered, searched and filtered here.
import { useDeferredValue, useMemo } from "react";
import type { Source } from "./source";
import type { DataTableColumn, DataTableView } from "./types";
import { choicesOf, findRows, indexOf, sortRows } from "./values";

const NONE: readonly never[] = [];

interface Options<Row> {
  rows: readonly Row[] | undefined;
  columns: readonly DataTableColumn<Row>[];
  keyOf: (row: Row) => string;
  view: DataTableView;
  loading: boolean;
  locale: string;
}

export function useRows<Row>({ rows = NONE, columns, keyOf, view, loading, locale }: Options<Row>): Source<Row> {
  // Typing stays quick: the rows follow when there's time.
  const { search, filters, sort } = useDeferredValue(view);
  const isLate = search !== view.search || filters !== view.filters || sort !== view.sort;

  // Built at the first search, and again only for other rows or columns.
  const index = useMemo(() => {
    let made: ReadonlyMap<Row, string> | undefined;
    return () => (made ??= indexOf(rows, columns));
  }, [rows, columns]);
  const ordered = useMemo(() => sortRows(rows, columns, sort, locale), [rows, columns, sort, locale]);
  const found = useMemo(
    () => findRows(ordered, columns, { search, filters }, index),
    [ordered, columns, search, filters, index],
  );

  const keys = useMemo(() => {
    let made: readonly string[] | undefined;
    return () => (made ??= found.map(keyOf));
  }, [found, keyOf]);

  return {
    total: loading && rows.length === 0 ? undefined : found.length,
    at: (place) => found[place],
    isBusy: loading || isLate,
    hasFailed: false,
    retry: () => undefined,
    keys,
    choices: (id) => {
      const column = columns.find((one) => one.id === id);
      if (!column) return [];
      // Counted among what the other filters leave.
      const others = Object.fromEntries(Object.entries(filters).filter(([other]) => other !== id));
      return choicesOf(column, findRows(rows, columns, { search, filters: others }, index), locale);
    },
  };
}
