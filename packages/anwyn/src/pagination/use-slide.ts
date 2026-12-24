// Slides the numbers to their new places in the row, and keeps the focus when the one that has it leaves.
import { useRef, type FocusEvent, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

const TIMING = { duration: 320, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" };

interface Slide {
  /** Takes the focus to the current page once it has changed. */
  follow: () => void;
  onFocus: (event: FocusEvent) => void;
  onBlur: () => void;
}

/** `row` says which cells there are; `page` which is current. */
export function useSlide(list: RefObject<HTMLElement | null>, row: string, page: number): Slide {
  const slots = useRef(new Map<Element, number>());
  const moves = useRef(new Map<Element, Animation>());
  const was = useRef(page);
  const follows = useRef(false);
  const held = useRef<Element | null>(null);

  useIsoLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const onway = page >= was.current ? 1 : -1;
    was.current = page;
    const before = slots.current;
    const now = new Map([...el.querySelectorAll("li")].map((cell, slot) => [cell as Element, slot]));
    slots.current = now;
    const running = moves.current;
    moves.current = new Map();

    if (before.size > 0 && !prefersReducedMotion()) {
      const way = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      for (const [cell, slot] of now) {
        const from = before.get(cell);
        // Turned back halfway, it starts from where it is.
        const left = running.has(cell) ? parseFloat(getComputedStyle(cell).translate) || 0 : 0;
        const wide = (cell as HTMLElement).offsetWidth * way;
        const start = from === undefined ? onway * wide : (from - slot) * wide + left;
        running.get(cell)?.cancel();
        if (start === 0) continue;
        const frames: PropertyIndexedKeyframes = { translate: [`${start}px`, "0px"] };
        if (from === undefined) frames.opacity = [0, 1];
        moves.current.set(cell, cell.animate(frames, TIMING));
      }
    }
  }, [list, row]);

  useIsoLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    // React keeps quiet about a blur while it removes the cell that had the focus, so it's still remembered here.
    const lost = held.current !== null && !held.current.isConnected;
    if (follows.current || lost) el.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true });
    follows.current = false;
  }, [list, row, page]);

  return {
    follow: () => {
      follows.current = true;
    },
    onFocus: (event) => {
      held.current = event.target;
    },
    onBlur: () => {
      held.current = null;
    },
  };
}
