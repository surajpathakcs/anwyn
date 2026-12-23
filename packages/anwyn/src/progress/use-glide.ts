import { useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion } from "../internal/media";
import { createBar, startOf, type Bar } from "./engine";
import type { ProgressStatus } from "./types";

export interface Gliding {
  fill: RefObject<HTMLSpanElement | null>;
  /** The ends for the server and the first paint. They never change: the engine takes over. */
  start: [from: number, to: number];
  /** The whole number the bar has reached. */
  figure: number;
  arrived: boolean;
}

export function useGlide(value: number | null, status: ProgressStatus): Gliding {
  const still = useReducedMotion();
  const fill = useRef<HTMLSpanElement>(null);
  const bar = useRef<Bar>(null);
  const [first] = useState(() => ({ value, status, still }));
  const [start] = useState(() => startOf(first));
  const [shown, setShown] = useState(() => ({
    figure: Math.floor(start[1]),
    arrived: value !== null || status === "done",
  }));

  useEffect(() => {
    if (!fill.current) return;
    const made = createBar(fill.current, first, (figure, arrived) => setShown({ figure, arrived }));
    bar.current = made;
    return () => made.dispose();
  }, [first]);
  useEffect(() => {
    bar.current?.set({ value, status, still });
  }, [value, status, still]);

  return { fill, start, ...shown };
}
