// Drags a knob along its track. The position is a CSS variable, written straight to the track.
import { useCallback, useRef, type PointerEvent, type RefObject } from "react";
import { clamp } from "../internal/math";

/** How far along counts as the end: a finger rarely stops exactly there. */
const ENOUGH = 0.92;

interface Drag {
  from: number;
  length: number;
}

export interface Slide {
  handlers: {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    onPointerUp: () => void;
    onPointerCancel: () => void;
  };
  /** Moves the knob: 0 is the start, 1 the end. */
  place: (progress: number) => void;
}

export function useSlide(track: RefObject<HTMLElement | null>, blocked: () => boolean, onEnd: () => void): Slide {
  const drag = useRef<Drag | null>(null);
  const progress = useRef(0);

  const place = useCallback(
    (to: number) => {
      progress.current = to;
      track.current?.style.setProperty("--slide", to.toFixed(4));
    },
    [track],
  );
  const release = (finish: boolean): void => {
    if (!drag.current) return;
    drag.current = null;
    track.current?.removeAttribute("data-anwyn-dragging");
    // Something else may have begun since the drag did.
    const arrived = finish && progress.current >= ENOUGH && !blocked();
    place(arrived ? 1 : 0);
    if (arrived) onEnd();
  };

  return {
    place,
    handlers: {
      onPointerDown(event) {
        if (event.button !== 0 || blocked() || !track.current) return;
        const knob = event.currentTarget;
        const inset = knob.offsetLeft;
        drag.current = { from: event.clientX, length: track.current.clientWidth - knob.offsetWidth - inset * 2 };
        track.current.setAttribute("data-anwyn-dragging", "");
        knob.setPointerCapture(event.pointerId);
      },
      onPointerMove(event) {
        if (!drag.current) return;
        const { from, length } = drag.current;
        place(length > 0 ? clamp((event.clientX - from) / length) : 0);
      },
      onPointerUp: () => release(true),
      onPointerCancel: () => release(false),
    },
  };
}
