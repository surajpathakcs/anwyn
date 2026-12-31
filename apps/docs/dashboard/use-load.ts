"use client";

import { useCallback, useEffect, useState } from "react";

interface Loaded<T> {
  /** What came last. It stays while the next is on its way. */
  data: T | undefined;
  /** The last try didn't work. */
  failed: boolean;
  /** Fetches it again, after a change or a failure. */
  again: () => void;
  /** Puts in what a save gave back, without fetching. */
  put: (data: T) => void;
}

/**
 * Fetches when the page opens and whenever `ask` changes. `load` has to be the same function every time, so write it
 * outside the component. If you already have TanStack Query or SWR, use that and delete this.
 */
export function useLoad<A, T>(load: (ask: A, signal: AbortSignal) => Promise<T>, ask: A): Loaded<T> {
  const [round, setRound] = useState(0);
  const [state, setState] = useState<{ data: T | undefined; failed: boolean }>({ data: undefined, failed: false });

  useEffect(() => {
    const stop = new AbortController();
    load(ask, stop.signal).then(
      (data) => {
        if (!stop.signal.aborted) setState({ data, failed: false });
      },
      () => {
        if (!stop.signal.aborted) setState((old) => ({ ...old, failed: true }));
      },
    );
    return () => stop.abort();
  }, [load, ask, round]);

  const again = useCallback(() => setRound((n) => n + 1), []);
  const put = useCallback((data: T) => setState({ data, failed: false }), []);
  return { ...state, again, put };
}
