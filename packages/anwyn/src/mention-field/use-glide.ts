import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import type { Box } from "../internal/place";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";

interface Glide {
  /** The words have changed: takes the box from the height it had to the one it has now. */
  move: () => void;
  stop: () => void;
}

function glideOf(el: HTMLElement): Glide {
  let last = { height: 0, width: 0 };
  let running: Animation | null = null;
  const stop = (): void => {
    running?.cancel();
    running = null;
    el.style.overflow = "";
  };
  const move = (): void => {
    // Part way through one, the next starts from where that has got to.
    const from = running ? el.offsetHeight : last.height;
    stop();
    const now = { height: el.offsetHeight, width: el.offsetWidth };
    // A new width changes the height too, and nobody typed that.
    const isTyped = now.width === last.width;
    last = now;
    if (!isTyped || !from || from === now.height || prefersReducedMotion()) return;
    // Or it would show a scrollbar while there's not yet room for the new line.
    if (el.scrollHeight <= el.clientHeight) el.style.overflow = "clip";
    const mine = el.animate([{ height: `${from}px` }, { height: `${now.height}px` }], {
      duration: 200,
      easing: "cubic-bezier(0.2, 0.9, 0.2, 1)",
    });
    running = mine;
    const done = (): void => {
      if (running === mine) stop();
    };
    mine.finished.then(done, done);
  };
  return { move, stop };
}

/** Scrolls no further than it must for this line to be seen. */
function reveal(el: HTMLElement, line: Box): void {
  const { top, bottom } = el.getBoundingClientRect();
  if (line.top < top) el.scrollTop -= top - line.top;
  else if (line.top + line.height > bottom) el.scrollTop += line.top + line.height - bottom;
}

/** Keeps the line with the caret in sight while typing. The browser is too early: the box hasn't grown yet. */
export function useReveal(box: RefObject<HTMLElement | null>, lineOf: () => Box | null, text: string): void {
  const now = useLatest(lineOf);
  useIsoLayoutEffect(() => {
    const line = now.current();
    if (box.current && line) reveal(box.current, line);
  }, [box, now, text]);
}

/** The box takes a moment to become as tall as its words, whenever `text` makes it so. */
export function useGlide(box: RefObject<HTMLElement | null>, text: string): void {
  const glide = useRef<Glide | null>(null);
  useIsoLayoutEffect(() => {
    if (!box.current) return;
    const mine = glideOf(box.current);
    glide.current = mine;
    return () => {
      mine.stop();
      glide.current = null;
    };
  }, [box]);
  useIsoLayoutEffect(() => glide.current?.move(), [text]);
}
