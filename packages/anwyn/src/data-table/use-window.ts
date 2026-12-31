// Follows the scroll of a long list, and says which rows to draw.
import { useEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useIsoLayoutEffect } from "../internal/ref";
import { spanAt, type Span } from "./window";

/** A row's height before it's been measured, and the box's: 3em and 32em at the usual size. */
const ROW = 45;
const BOX = 480;

const putAt = (el: HTMLElement, top: number): void => {
  el.scrollTop = top;
};

interface Options {
  scroller: RefObject<HTMLDivElement | null>;
  count: number;
  /** A page draws all of its rows. */
  isPaged: boolean;
  /** When this changes the list is another one, and starts at its top. */
  key: string;
}

/** The rows to draw, and how tall each one is. They are all as tall as each other. */
export function useWindow({ scroller, count, isPaged, key }: Options): { span: Span; row: number } {
  const [row, setRow] = useState(ROW);
  const [seen, setSeen] = useState<Span>(() => spanAt(0, BOX, ROW, Infinity));

  const isEmpty = count === 0;
  useIsoLayoutEffect(() => {
    const el = scroller.current;
    if (!el || isPaged) return;
    const measure = (): number => {
      const drawn = el.querySelector<HTMLElement>("tr[data-key]")?.offsetHeight;
      return drawn && drawn > 0 ? drawn : row;
    };
    const look = (): void => {
      const tall = measure();
      // Other rows, such as cards on a phone that's been turned: the same row stays at the top.
      if (tall !== row) {
        putAt(el, (el.scrollTop / row) * tall);
        setRow(tall);
      }
      const next = spanAt(el.scrollTop, el.clientHeight || BOX, tall, Infinity);
      setSeen((old) => (old.from === next.from && old.to === next.to ? old : next));
    };
    look();
    // Drawn in the same frame as the scroll, or a pulled scrollbar would run ahead of the rows.
    const onScroll = (): void => flushSync(look);
    el.addEventListener("scroll", onScroll, { passive: true });
    const sizes = new ResizeObserver(look);
    sizes.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      sizes.disconnect();
    };
  }, [scroller, isPaged, row, isEmpty]);

  useEffect(() => {
    if (scroller.current && !isPaged) putAt(scroller.current, 0);
  }, [scroller, isPaged, key]);

  if (isPaged) return { span: { from: 0, to: count }, row };
  const to = Math.min(count, seen.to);
  return { span: { from: Math.min(seen.from, Math.max(0, to - 1)), to }, row };
}
