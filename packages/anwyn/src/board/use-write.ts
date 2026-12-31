// Which column a card is being written in, and keeping what was written.
import { useState } from "react";
import { flushSync } from "react-dom";
import { useLatest } from "../internal/ref";
import type { BoardProps, BoardLabels } from "./types";

export function useWrite<T>(
  props: Pick<BoardProps<T>, "columns" | "onWrite">,
  say: Required<BoardLabels>,
  announce: (words: string) => void,
) {
  const latest = useLatest(props);
  const [column, setColumn] = useState<string | null>(null);

  const keep = (id: string, lines: readonly string[]): void => {
    for (const line of lines) {
      // One at a time, so that each call sees the columns the last one left.
      flushSync(() => latest.current.onWrite?.(line, id));
    }
    const title = latest.current.columns.find((c) => c.id === id)?.title;
    const last = lines.at(-1);
    if (title !== undefined && last !== undefined) announce(say.added(last, title));
  };

  /** Leaves alone a writer that has opened somewhere else meanwhile. */
  const close = (id: string): void => setColumn((now) => (now === id ? null : now));

  return { column, open: setColumn, keep, close };
}
