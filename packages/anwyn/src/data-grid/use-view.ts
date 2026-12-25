// Which rows are drawn: those in view and a few more.
import { useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";

/** Drawn beyond the edges, so that a slow scroll never waits. They come and go so many at a time. */
const SPARE = 6;
const STEP = 4;
/** Before anything is measured, as on a server. */
const FIRST = { from: 0, to: 24 };
/** A row's height where nothing can be measured. */
const USUAL = 35;

/** The height of a row, to a part of a pixel. */
function heightIn(el: HTMLElement | null, count: number): number {
  const body = el?.querySelector("[data-body]");
  return (body && count > 0 ? body.getBoundingClientRect().height / count : 0) || USUAL;
}

export function useView(scroller: RefObject<HTMLDivElement | null>, count: number) {
  const [drawn, setDrawn] = useState(FIRST);
  const latest = useLatest(count);

  const some = count > 0;
  const rowHeight = (): number => heightIn(scroller.current, count);

  useIsoLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = (): void => {
      if (el.clientHeight === 0) return;
      const height = heightIn(el, latest.current);
      const from = Math.max(0, Math.floor(el.scrollTop / height / STEP) * STEP - SPARE);
      const to = Math.ceil((el.scrollTop + el.clientHeight) / height / STEP) * STEP + SPARE;
      setDrawn((was) => (was.from === from && was.to === to ? was : { from, to }));
    };
    // Drawn in the same frame as the scroll, or its rows would come one too late.
    const onScroll = (): void => flushSync(measure);
    measure();
    el.addEventListener("scroll", onScroll, { passive: true });
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    const body = some ? el.querySelector("[data-body]") : null;
    if (body) sizes.observe(body);
    return () => {
      el.removeEventListener("scroll", onScroll);
      sizes.disconnect();
    };
  }, [scroller, latest, some]);

  return {
    /** The rows to draw, in order, with those that must stay whatever is in view. */
    rows: (kept: readonly number[]): number[] => {
      const [from, to] = [Math.min(drawn.from, count), Math.min(drawn.to, count)];
      const inView = Array.from({ length: to - from }, (_, i) => from + i);
      const away = [...new Set(kept)].filter((row) => row >= 0 && row < count && (row < from || row >= to));
      return away.length > 0 ? [...inView, ...away].sort((a, b) => a - b) : inView;
    },
    rowHeight,
    /** How many rows a Page key goes by. */
    page: (): number => Math.max(1, Math.floor((scroller.current?.clientHeight ?? 0) / rowHeight()) - 2),
  };
}
export type View = ReturnType<typeof useView>;
