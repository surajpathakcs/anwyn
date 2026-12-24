// Scrolling the options, where there are more than there's room for.
import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

const overflows = (list: HTMLElement): boolean => list.scrollWidth - list.clientWidth > 1;
const gently = (): ScrollBehavior => (prefersReducedMotion() ? "instant" : "smooth");

/** Brings an option to the middle. */
function centre(list: HTMLElement, cell: Element, behavior: ScrollBehavior): void {
  if (!overflows(list)) return;
  const a = list.getBoundingClientRect();
  const b = cell.getBoundingClientRect();
  list.scrollBy({ left: b.left + b.width / 2 - (a.left + a.width / 2), behavior });
}

/** Brings an option to the middle if any of it is cut off. */
export function bring(list: HTMLElement, cell: Element | null): void {
  if (!cell) return;
  const a = list.getBoundingClientRect();
  const b = cell.getBoundingClientRect();
  if (b.left < a.left - 1 || b.right > a.right + 1) centre(list, cell, gently());
}

/** Keeps option `index` in view as it changes, and as the room for it does. -1 leaves the list where it is. */
export function useReveal(track: RefObject<HTMLElement | null>, index: number, key: string): void {
  const last = useRef({ key: "", widths: "" });

  useIsoLayoutEffect(() => {
    const el = track.current;
    const list = el?.parentElement;
    const cell = index < 0 ? undefined : el?.children[index];
    if (!list || !cell) return;
    const widths = (): string => `${list.clientWidth} ${list.scrollWidth}`;
    // The first time, and among other options, there is nowhere it comes from.
    centre(list, cell, last.current.key === key ? gently() : "instant");
    last.current = { key, widths: widths() };
    // With less room, or larger words, it may have ended up out of sight.
    const watch = new ResizeObserver(() => {
      if (widths() === last.current.widths) return;
      last.current.widths = widths();
      centre(list, cell, "instant");
    });
    watch.observe(list);
    watch.observe(el);
    return () => watch.disconnect();
  }, [track, index, key]);
}

/** A line of the wheel, where it counts in lines (px). */
const LINE = 16;

/** Lets a wheel that only goes up and down scroll the list, for as long as there is somewhere to go. */
export function useWheel(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const onWheel = (event: WheelEvent): void => {
      const { deltaX, deltaY, deltaMode } = event;
      if (event.ctrlKey || event.shiftKey || Math.abs(deltaX) >= Math.abs(deltaY) || !overflows(list)) return;
      const by = deltaY * (deltaMode === 1 ? LINE : deltaMode === 2 ? list.clientWidth : 1);
      const before = list.scrollLeft;
      list.scrollBy({ left: getComputedStyle(list).direction === "rtl" ? -by : by, behavior: "instant" });
      if (list.scrollLeft !== before) event.preventDefault();
    };
    // Asked for by hand: React's own can't keep the page still.
    list.addEventListener("wheel", onWheel, { passive: false });
    return () => list.removeEventListener("wheel", onWheel);
  }, [ref]);
}
