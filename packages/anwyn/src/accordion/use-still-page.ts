// Keeps the page still while rows open and close. It only moves when the pressed title would leave at the top.
import { useRef } from "react";
import { useIsoLayoutEffect } from "../internal/ref";

/** A little longer than a row takes to close, in milliseconds. */
const CLOSING = 400;
/** How near the top the pressed title may come, in pixels: room for a header that stays there. */
const ROOM = 96;

/** What scrolls `el`: a box around it, or else the page. */
function scrollerOf(el: Element): HTMLElement {
  for (let box = el.parentElement; box && box !== document.body; box = box.parentElement)
    if (box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)) return box;
  return document.documentElement;
}

/** Returns what to call with a title just before its press changes anything. */
export function useStillPage(): (title: HTMLElement) => void {
  const pressed = useRef<{ title: HTMLElement; top: number } | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useIsoLayoutEffect(() => {
    const now = pressed.current;
    if (!now) return;
    pressed.current = null;
    const { title, top } = now;
    const scroller = scrollerOf(title);
    const edge = scroller === document.documentElement ? 0 : scroller.getBoundingClientRect().top;
    // One that was nearer the top than that already stays where it was.
    const highest = Math.min(top, edge + ROOM);
    // Or the browser scrolls by itself, to keep what's below the rows where it is.
    const anchor = scroller.style.overflowAnchor;
    scroller.style.overflowAnchor = "none";
    let frame = 0;
    const done = (): void => {
      cancelAnimationFrame(frame);
      scroller.style.overflowAnchor = anchor;
      for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) window.removeEventListener(type, done);
      stop.current = null;
    };
    const end = performance.now() + CLOSING;
    const watch = (): void => {
      const by = title.getBoundingClientRect().top - highest;
      if (by <= -0.5) scroller.scrollBy({ top: by, behavior: "instant" });
      if (performance.now() < end) frame = requestAnimationFrame(watch);
      else done();
    };
    // The visitor's own scrolling wins.
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"])
      window.addEventListener(type, done, { passive: true });
    stop.current = done;
    watch();
  });
  useIsoLayoutEffect(() => () => stop.current?.(), []);

  return (title) => {
    stop.current?.();
    pressed.current = { title, top: title.getBoundingClientRect().top };
  };
}
