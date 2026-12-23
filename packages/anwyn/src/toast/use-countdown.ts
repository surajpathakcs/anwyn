// Calls back after a while, not counting the time it was told to wait.
import { useEffect, useRef } from "react";
import { useLatest } from "../internal/ref";

interface Countdown {
  /** In ms. */
  time: number;
  /** A new one starts the time again. */
  version: number;
  running: boolean;
}

export function useCountdown({ time, version, running }: Countdown, onEnd: () => void): void {
  const left = useRef(time);
  const end = useLatest(onEnd);

  useEffect(() => {
    left.current = time;
  }, [time, version]);

  useEffect(() => {
    if (!running) return;
    let timer = 0;
    let since = 0;
    const start = (): void => {
      since = performance.now();
      timer = window.setTimeout(() => end.current(), left.current);
    };
    const stop = (): void => {
      if (timer) left.current -= performance.now() - since;
      clearTimeout(timer);
      timer = 0;
    };
    // Nobody reads a message in a tab they aren't looking at.
    const onVisibility = (): void => {
      stop();
      if (!document.hidden) start();
    };
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [running, time, version, end]);
}
