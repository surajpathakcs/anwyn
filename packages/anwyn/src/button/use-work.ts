// Follows the promise a press started, and turns it into a status with unhurried timing.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { HOLD, ringLeft, SHOW_AFTER } from "./timing";
import type { ButtonStatus } from "./types";

export interface Work {
  status: ButtonStatus;
  /** True from the press until the result shows, including the moment before the ring appears. */
  running: RefObject<boolean>;
  /** Shows the progress of `promise`. A rejection still reaches the page's error handling. */
  follow: (promise: PromiseLike<unknown>) => void;
}

export function useWork(): Work {
  const [status, setStatus] = useState<ButtonStatus>("idle");
  const running = useRef(false);
  const run = useRef(0);
  const timer = useRef(0);

  useEffect(
    () => () => {
      run.current++;
      clearTimeout(timer.current);
    },
    [],
  );

  const follow = useCallback((promise: PromiseLike<unknown>) => {
    const id = ++run.current;
    let shownAt: number | null = null;
    const later = (ms: number, then: () => void): void => {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(then, ms);
    };

    running.current = true;
    setStatus("idle");
    later(SHOW_AFTER, () => {
      shownAt = performance.now();
      setStatus("busy");
    });

    const settle = (result: "done" | "failed"): void => {
      if (id !== run.current) return; // unmounted
      later(ringLeft(shownAt, performance.now()), () => {
        running.current = false;
        setStatus(result);
        later(HOLD[result], () => setStatus("idle"));
      });
    };
    void Promise.resolve(promise).then(
      () => settle("done"),
      (error: unknown) => {
        settle("failed");
        throw error;
      },
    );
  }, []);

  return { status, running, follow };
}

export const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";
