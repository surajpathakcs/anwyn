// Slides the mark along beneath a finger or the mouse, and chooses where it's let go.
import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { clamp } from "../internal/math";
import { useFollow } from "../internal/use-follow";
import { nearest } from "./walk";

/** What moves less than this is a press (px). */
export const SLOP = 4;
/** The click of a finger comes this long after it's let go, at most (ms). */
export const LATE = 500;

export interface AlongHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

/** `over` is the option the mark is held on, or null. */
export function useAlong(): { over: number | null; handlers: AlongHandlers } {
  const [over, setOver] = useState<number | null>(null);
  const held = useRef<{ slid: boolean; dropped: boolean } | null>(null);
  const ended = useRef(-Infinity);
  const follow = useFollow();

  const handlers: AlongHandlers = {
    onPointerDown(event) {
      ended.current = -Infinity;
      const list = event.currentTarget;
      if (event.button !== 0 || !event.isPrimary) return;
      // A list too long for its place is scrolled by a finger instead.
      if (event.pointerType === "touch" && list.scrollWidth > list.clientWidth) return;
      const radios = [...list.querySelectorAll("input")];
      const from = event.clientX;
      const grip = { slid: false, dropped: false };
      held.current = grip;
      let at = -1;

      follow(
        event.pointerId,
        ({ clientX }) => {
          if (grip.dropped || (!grip.slid && Math.abs(clientX - from) < SLOP)) return;
          const spans = radios.map((radio) => (radio.matches(":disabled") ? null : radio.getBoundingClientRect()));
          // Past the edge it stays on the last one that can be seen.
          const { left, right } = list.getBoundingClientRect();
          at = nearest(spans, clamp(clientX, left + 1, right - 1));
          if (at < 0) return;
          grip.slid = true;
          setOver(at);
        },
        (up, cancelled) => {
          held.current = null;
          setOver(null);
          if (!grip.slid || cancelled) return;
          ended.current = up.timeStamp;
          if (grip.dropped) return;
          if (list.contains(document.activeElement)) radios[at].focus({ preventScroll: true });
          radios[at].click();
        },
      );
    },
    onClickCapture(event) {
      // The click that ends a slide would choose what was pressed first. A key's click, and ours, count none.
      if (event.detail === 0 || event.timeStamp - ended.current >= LATE) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onKeyDown(event) {
      if (event.key !== "Escape" || !held.current) return;
      event.stopPropagation(); // a dialog around it stays open
      held.current.slid = true;
      held.current.dropped = true;
      setOver(null);
    },
  };
  return { over, handlers };
}
