// Holds a pressed title where it was on screen while a row above it closes, by scrolling as much as it would have moved.
import { useRef } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

/** A little longer than a row takes to close, in milliseconds. */
const CLOSING = 400;

/** What scrolls `el`: a box around it, or else the window. */
function scrollerOf(el: Element): Element | Window {
  for (let box = el.parentElement; box && box !== document.body; box = box.parentElement)
    if (box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)) return box;
  return window;
}

/** Returns what to call with a title just before its press changes anything. */
export function useKeepPlace(): (title: HTMLElement) => void {
  const held = useRef<{ title: HTMLElement; top: number } | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useIsoLayoutEffect(() => {
    const now = held.current;
    if (!now) return;
    held.current = null;
    const { title, top } = now;
    const scroller = scrollerOf(title);
    let frame = 0;
    const done = (): void => {
      cancelAnimationFrame(frame);
      for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) window.removeEventListener(type, done);
      stop.current = null;
    };
    const end = performance.now() + CLOSING;
    const hold = (): void => {
      const by = title.getBoundingClientRect().top - top;
      if (Math.abs(by) >= 0.5) scroller.scrollBy({ top: by, behavior: "instant" });
      if (performance.now() < end) frame = requestAnimationFrame(hold);
      else done();
    };
    // The visitor's own scrolling wins.
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
      window.addEventListener(type, done, { passive: true });
    stop.current = done;
    hold();
  });
  useIsoLayoutEffect(() => () => stop.current?.(), []);

  return (title) => {
    stop.current?.();
    held.current = { title, top: title.getBoundingClientRect().top };
  };
}
