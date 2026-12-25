// Which notices are shown and where, which wait, and saying how many have come.
import { useEffect, useRef, useState } from "react";
import { NOTHING, oldestOf, place, timeOf, type Placing } from "./feed";
import type { Notice } from "./types";

/** New ones are said at most this often, in ms. */
const SAY_EVERY = 4000;

export function useNews(items: readonly Notice[], holding: boolean) {
  const [state, setState] = useState<{ items: readonly Notice[]; placing: Placing }>(() => ({
    items,
    placing: place(NOTHING, items, false),
  }));
  if (state.items !== items) setState({ items, placing: place(state.placing, items, holding) });
  const letIn = (): void => setState((now) => ({ ...now, placing: place(NOTHING, now.items, false) }));
  return { ...state.placing, letIn };
}

/** "2 new" for those that have come since it was last said. */
export function useArrivals(items: readonly Notice[], words: (count: number) => string): string {
  const [said, setSaid] = useState("");
  const known = useRef<Map<string, number>>(null);
  const fresh = useRef(0);
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const word = useRef(words);
  useEffect(() => {
    word.current = words;
    if (!known.current) {
      known.current = new Map(items.map(({ id, at }) => [id, timeOf(at)]));
      return;
    }
    const oldest = oldestOf(known.current);
    for (const { id, read, at } of items)
      if (!known.current.has(id)) {
        known.current.set(id, timeOf(at));
        if (!read && timeOf(at) >= oldest) fresh.current++;
      }
    if (fresh.current === 0 || timer.current !== undefined) return;
    const say = (): void => {
      timer.current = undefined;
      last.current = Date.now();
      // Twice the same words are only heard once, so every other one has a space the more.
      const next = word.current(fresh.current);
      setSaid((before) => (before === next ? `${next} ` : next));
      fresh.current = 0;
    };
    timer.current = setTimeout(say, Math.max(0, last.current + SAY_EVERY - Date.now()));
  }, [items, words]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );
  return said;
}
