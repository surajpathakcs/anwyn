import { useCallback, useEffect, useState, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { nextAfter, type Beat } from "./plan";

/** Goes from one thing that happens to the next, and waits while nobody can see it. */
export function useClock(
  ref: RefObject<Element | null>,
  plan: readonly Beat[],
  when: "view" | "mount",
): { ms: number; skip: () => void; again: () => void } {
  const [ms, setMs] = useState(0);
  const [begun, setBegun] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (begun || when === "mount") return observeInView(el, setSeen);
    // The first time, enough of it to read. Taller than the window, it can't show more than a part.
    const threshold = Math.min(0.45, (window.innerHeight * 0.5) / (el.getBoundingClientRect().height || 1));
    return observeInView(
      el,
      (inView) => {
        if (!inView) return;
        setSeen(true);
        setBegun(true);
      },
      { threshold },
    );
  }, [ref, when, begun]);

  const goes = when === "mount" || (begun && seen);
  const next = nextAfter(plan, ms);
  useEffect(() => {
    if (!goes || next === null) return;
    const timer = window.setTimeout(() => setMs(next), next - ms);
    return () => clearTimeout(timer);
  }, [goes, next, ms]);

  return {
    ms,
    skip: useCallback(() => setMs(Infinity), []),
    again: useCallback(() => {
      setBegun(true);
      setMs(0);
    }, []),
  };
}
