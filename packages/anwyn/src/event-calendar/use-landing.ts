// Keeps the focus in the calendar when what had it goes away: made into an event, turned to another page, or removed.
import { useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useIsoLayoutEffect } from "../internal/ref";
import { activeIn } from "./find";
import { reveal } from "./scroll";

export function useLanding(body: RefObject<HTMLDivElement | null>, frame: RefObject<HTMLDivElement | null>) {
  /** What in the calendar has the focus. */
  const last = useRef<HTMLElement | null>(null);
  /** True while the focus is moved from here, rather than by the visitor. */
  const moving = useRef(false);

  const land = (): void => {
    const within = body.current;
    // The list isn't a page to go about in: there it's the first day's heading.
    const el = within
      ? (activeIn(within) ?? within)
      : frame.current?.querySelector<HTMLElement>("[data-page] [data-land]");
    moving.current = true;
    el?.focus({ preventScroll: true });
    moving.current = false;
    last.current = within && el ? el : null;
    if (el && el !== within) reveal(el);
  };

  // After every change, as the app may take an event away or add one at any time. A dialog that took the focus keeps it.
  useIsoLayoutEffect(() => {
    const el = last.current;
    if (!el || el.isConnected) return;
    last.current = null;
    const now = document.activeElement;
    if (now === null || now === document.body) land();
  });

  /** Makes a change, and keeps the focus with what it's about. */
  const keeping = (change: () => void, flush = true): void => {
    moving.current = true;
    if (flush) flushSync(change);
    else change();
    land();
  };

  return { last, moving, keeping };
}

export type Landing = ReturnType<typeof useLanding>;
