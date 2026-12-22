// Keeps the last removed item for a while, in case it's wanted back.
import { useCallback, useEffect, useRef, useState } from "react";

/** How long the chance to undo stays, in milliseconds. Waiting stops while it's pointed at or focused. */
export const UNDO_TIME = 6000;

export interface Removed<T> {
  item: T;
  at: number;
}

export function useUndo<T>() {
  const [removed, setRemoved] = useState<Removed<T> | null>(null);
  const timer = useRef(0);

  const wait = useCallback((on: boolean) => {
    clearTimeout(timer.current);
    if (on) timer.current = window.setTimeout(() => setRemoved(null), UNDO_TIME);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const keep = useCallback(
    (next: Removed<T>) => {
      setRemoved(next);
      wait(true);
    },
    [wait],
  );
  const forget = useCallback(() => {
    wait(false);
    setRemoved(null);
  }, [wait]);

  return { removed, keep, forget, wait };
}
