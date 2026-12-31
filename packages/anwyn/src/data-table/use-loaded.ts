// Rows that are on a server, fetched a block at a time as they're wanted.
import { useEffect, useRef, useState } from "react";
import { useLatest } from "../internal/ref";
import type { Source } from "./source";
import type { DataTableColumn, DataTablePart, DataTableProps, DataTableView } from "./types";
import { choicesOf } from "./values";

/** How long the reader has to stop typing, or scrolling, before anything is asked for (ms). */
const TYPING = 250;
const SCROLLING = 80;

interface Held<Row> {
  /** The question these answer. */
  key: string;
  total: number | undefined;
  blocks: Readonly<Record<number, readonly Row[]>>;
  failed: readonly number[];
}

interface Options<Row> extends Pick<DataTableProps<Row>, "load" | "first" | "version"> {
  columns: readonly DataTableColumn<Row>[];
  view: DataTableView;
  /** Rows to a block. */
  size: number;
  /** The blocks that are looked at. */
  wanted: readonly number[];
  isPaged: boolean;
  locale: string;
}

export function useLoaded<Row>(options: Options<Row>): Source<Row> {
  const { load, first, version, columns, view, size, wanted, isPaged, locale } = options;
  const { search, filters, sort } = view;
  const key = JSON.stringify([search, filters, sort, size, version]);
  const [held, setHeld] = useState<Held<Row>>(() => ({
    key,
    total: first?.total,
    blocks: first ? { [wanted[0] ?? 0]: first.rows } : {},
    failed: [],
  }));
  const isStale = held.key !== key;
  const latest = useLatest({ load, query: { search, filters, sort } });
  const flights = useRef(new Map<number, AbortController>());
  /** The last search and filters that were asked about. */
  const asked = useRef(JSON.stringify([search, filters]));

  const isHere = (block: number): boolean => {
    const rows = held.blocks[block] as readonly Row[] | undefined;
    if (isStale || !rows) return false;
    return rows.length >= Math.min(size, (held.total ?? Infinity) - block * size);
  };
  const missing = load ? wanted.filter((block) => !isHere(block) && (isStale || !held.failed.includes(block))) : [];
  const missingKey = missing.join();

  // Another question: whatever is on its way answers the old one.
  useEffect(() => {
    const all = flights.current;
    return () => {
      for (const flight of all.values()) flight.abort();
      all.clear();
    };
  }, [key]);

  useEffect(() => {
    if (missingKey === "") return;
    const all = flights.current;
    const { query } = latest.current;
    const words = JSON.stringify([query.search, query.filters]);

    const fetchBlock = async (block: number): Promise<void> => {
      const flight = new AbortController();
      all.set(block, flight);
      let part: DataTablePart<Row> | null = null;
      try {
        const answer = await latest.current.load?.({ ...query, offset: block * size, limit: size }, flight.signal);
        if (answer && Array.isArray(answer.rows) && answer.total >= 0) part = answer;
      } catch {
        // Told apart below: no part.
      }
      if (flight.signal.aborted) return;
      all.delete(block);
      setHeld((old) => {
        const same = old.key === key ? old : { key, total: undefined, blocks: {}, failed: [] };
        if (!part) return { ...same, failed: [...same.failed, block] };
        return { ...same, total: part.total, blocks: { ...same.blocks, [block]: part.rows } };
      });
    };
    const go = (): void => {
      asked.current = words;
      for (const block of missingKey.split(",").map(Number)) if (!all.has(block)) void fetchBlock(block);
    };

    const wait = words !== asked.current ? TYPING : isPaged ? 0 : SCROLLING;
    if (wait === 0) {
      go();
      return;
    }
    const timer = setTimeout(go, wait);
    return () => clearTimeout(timer);
  }, [key, missingKey, size, isPaged, latest]);

  return {
    total: held.total,
    at: (place) => (held.blocks[Math.floor(place / size)] as readonly Row[] | undefined)?.[place % size],
    isBusy: isStale || missing.length > 0,
    hasFailed: !isStale && wanted.some((block) => held.failed.includes(block)),
    retry: () => setHeld((old) => ({ ...old, failed: [] })),
    keys: null,
    choices: (id) => {
      const column = columns.find((one) => one.id === id);
      return column ? choicesOf(column, null, locale) : [];
    },
  };
}
