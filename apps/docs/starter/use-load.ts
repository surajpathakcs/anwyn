"use client";

import { useCallback, useEffect, useState } from "react";
import { useAccount } from "@/account/session";
import type { Result } from "@/account/types";

interface Loaded<T> {
  /** What came last. It stays while the next is on its way. */
  data: T | undefined;
  /** Why the last try didn't work, or null. */
  failed: { message?: string; isNotAllowed: boolean } | null;
  /** Fetches it again, after a change or a failure. */
  again: () => void;
}

/**
 * Fetches when the page opens, and again when `load` is another function. If the session has ended, it waits while they
 * sign in. If you already have TanStack Query or SWR, use that inside `ask` and delete this.
 */
export function useLoad<T>(load: () => Promise<Result<T>>): Loaded<T> {
  const { ask } = useAccount();
  const [round, setRound] = useState(0);
  const [state, setState] = useState<Omit<Loaded<T>, "again">>({ data: undefined, failed: null });

  useEffect(() => {
    let isCurrent = true;
    void ask(load).then((answer) => {
      if (!isCurrent) return;
      if (answer.ok) setState({ data: answer.data, failed: null });
      else {
        const failed = { message: answer.message, isNotAllowed: answer.reason === "not-allowed" };
        setState((old) => ({ ...old, failed }));
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [ask, load, round]);

  return { ...state, again: useCallback(() => setRound((n) => n + 1), []) };
}
