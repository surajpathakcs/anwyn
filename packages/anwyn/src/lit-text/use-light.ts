// The scroll effect: writes --anwyn-lit-p while the text is near the screen.
import { useEffect, useRef, useState, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { subscribeScrollFrame } from "../internal/scroll";
import { progress } from "./progress";

type State = "idle" | "live" | "done";

const noop = (): void => {};

export interface LightOptions {
  still: boolean;
  start: number;
  end: number;
  once: boolean;
  /** How many words. */
  n: number;
}

export function useLight({ still, start, end, once, n }: LightOptions): {
  own: RefObject<HTMLElement | null>;
  state: State;
} {
  const [state, setState] = useState<State>("idle");
  const own = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = own.current;
    if (still || n === 0 || !el) return;
    setState((s) => (s === "done" ? "idle" : s));
    let lastP = -1;
    let nextP = 0;
    let finished = false;
    let unsubscribe = noop;
    let stopObserving = noop;

    const finish = (): void => {
      finished = true;
      unsubscribe();
      unsubscribe = noop;
      stopObserving();
      stopObserving = noop;
    };
    const write = (p: number): void => {
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;
      // A CSS variable needs a string (exception to CONVENTIONS 11.5).
      el.style.setProperty("--anwyn-lit-p", p.toFixed(4));
      setState((s) => (s === "idle" ? "live" : s));
      if (once && p >= 1) {
        setState("done");
        finish();
      }
    };
    const measure = (): void => {
      const rect = el.getBoundingClientRect();
      nextP = progress(rect.top, rect.height, window.innerHeight, start, end);
    };
    const apply = (): void => write(nextP);

    stopObserving = observeInView(
      el,
      (inView) => {
        if (finished) return;
        if (inView) {
          if (unsubscribe === noop) unsubscribe = subscribeScrollFrame(measure, apply);
          return;
        }
        unsubscribe();
        unsubscribe = noop;
        write(el.getBoundingClientRect().bottom < 0 ? 1 : 0);
      },
      { rootMargin: "25% 0px" },
    );
    return () => {
      finished = true;
      unsubscribe();
      stopObserving();
      el.style.removeProperty("--anwyn-lit-p");
    };
  }, [still, start, end, once, n]);

  return { own, state };
}
