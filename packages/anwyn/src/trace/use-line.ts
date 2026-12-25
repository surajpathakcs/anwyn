// The timing of the line: how long a title stays, the ticking of the seconds, and what's read out.
import { useEffect, useRef, useState, type RefObject } from "react";
import { ALL } from "./line";

/** Each title can be read for at least this long, however quickly the steps go by (ms). */
const STAY = 450;
/** The next step often comes just after the last one ended. It waits this long before it sums up. */
const SETTLE = 700;
/** Between two titles that are read out. */
const HUSH = 6000;
const LEAVE = 360;

export interface Line {
  /** What the line shows now. */
  shown: string;
  /** That, and whatever is still rolling out. The order never changes, so a turn halfway is a smooth one. */
  keys: readonly string[];
}

/** Follows `target`, one title at a time. */
export function useLine(target: string, urgent: boolean): Line {
  const [line, setLine] = useState<Line>({ shown: target, keys: [target] });
  const since = useRef(0);
  const { shown, keys } = line;

  useEffect(() => {
    if (target === shown) return;
    const stay = since.current + STAY - performance.now();
    const wait = urgent ? 0 : Math.max(0, stay, target === ALL ? SETTLE : 0);
    const timer = setTimeout(() => {
      since.current = performance.now();
      setLine((old) => ({ shown: target, keys: old.keys.includes(target) ? old.keys : [...old.keys, target] }));
    }, wait);
    return () => clearTimeout(timer);
  }, [target, shown, urgent]);

  useEffect(() => {
    if (keys.length < 2) return;
    const timer = setTimeout(() => setLine((old) => ({ ...old, keys: [old.shown] })), LEAVE);
    return () => clearTimeout(timer);
  }, [keys, shown]);

  return line;
}

/** The time now, renewed as each whole second since `from` is full. Null until the page is live. */
export function useNow(on: boolean, from: number): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    let timer = setTimeout(function tick() {
      const at = Date.now();
      setNow(at);
      timer = setTimeout(tick, 1010 - (Math.max(0, at - from) % 1000));
    }, 0);
    return () => clearTimeout(timer);
  }, [on, from]);
  return now;
}

/** What to read out: the text of `title` as `key` changes, now and then. What's urgent is said at once. */
export function useSay(title: RefObject<HTMLElement | null>, key: string, ending: string, urgent: boolean): string {
  const [said, setSaid] = useState("");
  const last = useRef({ key, at: -HUSH });

  useEffect(() => {
    if (key === last.current.key) return;
    const wait = urgent ? 0 : Math.max(0, last.current.at + HUSH - performance.now());
    const timer = setTimeout(() => {
      last.current = { key, at: performance.now() };
      const text = title.current?.textContent ?? "";
      setSaid(ending ? `${text}. ${ending}` : text);
    }, wait);
    return () => clearTimeout(timer);
  }, [title, key, ending, urgent]);

  return said;
}
