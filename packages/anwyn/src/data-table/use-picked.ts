// Which rows are chosen. Their keys are kept, so they stay chosen on another page.
import { useCallback, useMemo, useRef, useState } from "react";
import { add } from "../internal/range";
import { useLatest } from "../internal/ref";
import type { Source } from "./source";
import type { DataTableProps } from "./types";

interface Options<Row> extends Pick<DataTableProps<Row>, "selected" | "defaultSelected" | "onSelectedChange"> {
  keyOf: (row: Row) => string;
  source: Source<Row>;
  /** The places on this page, or null for one long list. */
  page: { from: number; to: number } | null;
}

export interface Picked {
  keys: readonly string[];
  has: ReadonlySet<string>;
  /** What "select all" stands for: every match, or this page if the rest aren't here. Null when it can't be said. */
  all: { isOn: boolean; isMixed: boolean; toggle: () => void } | null;
  toggle: (key: string, place: number, shift: boolean) => void;
  clear: () => void;
}

export function usePicked<Row>(options: Options<Row>): Picked {
  const { selected, defaultSelected = [], onSelectedChange, keyOf, source, page } = options;
  const [own, setOwn] = useState<readonly string[]>(defaultSelected);
  const keys = selected ?? own;
  const has = useMemo(() => new Set(keys), [keys]);
  /** Where a Shift starts from. */
  const start = useRef<{ key: string; place: number } | null>(null);

  const set = (next: string[]): void => {
    setOwn(next);
    onSelectedChange?.(next);
  };
  const keyAt = (place: number): string | null => {
    const row = source.at(place);
    return row === undefined ? null : keyOf(row);
  };
  const between = (from: number, to: number): string[] =>
    Array.from({ length: to - from + 1 }, (_, i) => keyAt(from + i)).filter((key) => key !== null);

  const now = useLatest({ keys, has, set, keyAt, between });
  const toggle = useCallback(
    (key: string, place: number, shift: boolean): void => {
      const { keys, has, set, keyAt, between } = now.current;
      const from = start.current;
      start.current = { key, place };
      // Only while the first one is still where it was: the order may have changed since.
      const isRun = shift && from?.key !== undefined && keyAt(from.place) === from.key;
      const those = isRun ? between(Math.min(from.place, place), Math.max(from.place, place)) : [key];
      const gone = new Set(those);
      set(has.has(key) ? keys.filter((one) => !gone.has(one)) : add(keys, those));
    },
    [now],
  );

  const every = source.keys?.() ?? (page ? between(page.from, page.to - 1) : null);
  const count = useMemo(() => every?.reduce((sum, key) => sum + (has.has(key) ? 1 : 0), 0) ?? 0, [every, has]);
  const isOn = every !== null && every.length > 0 && count === every.length;
  return {
    keys,
    has,
    all: every && {
      isOn,
      isMixed: !isOn && count > 0,
      toggle: () => {
        const those = new Set(every);
        set(isOn ? keys.filter((key) => !those.has(key)) : add(keys, every));
      },
    },
    toggle,
    clear: () => set([]),
  };
}
