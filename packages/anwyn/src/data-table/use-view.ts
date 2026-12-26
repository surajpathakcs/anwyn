// What the reader has set, kept here or by the app.
import { useState } from "react";
import { useLatest } from "../internal/ref";
import type { DataTableProps, DataTableView } from "./types";
import { isSet } from "./values";

export const START: DataTableView = { search: "", filters: {}, sort: null, page: 1, hidden: [] };

export type Change = (part: Partial<DataTableView>) => void;

type Options = Pick<DataTableProps<never>, "view" | "defaultView" | "onViewChange">;

/** The view, and a way to change part of it. Anything that changes which rows there are goes back to the first page. */
export function useView({ view, defaultView, onViewChange }: Options): [DataTableView, Change] {
  const [own, setOwn] = useState<DataTableView>(() => ({ ...START, ...defaultView }));
  const now = view ?? own;
  const latestRef = useLatest(now);
  const change: Change = (part) => {
    const next = { ...latestRef.current, ...part };
    if (part.filters) next.filters = Object.fromEntries(Object.entries(part.filters).filter(([, one]) => isSet(one)));
    if (part.page === undefined && !part.hidden) next.page = 1;
    // Two changes in one go build on each other.
    latestRef.current = next;
    setOwn(next);
    onViewChange?.(next);
  };
  return [now, change];
}
