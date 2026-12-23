// Drag the month sideways to change it. A finger moving up or down still scrolls the page.
import { useRef, type PointerEvent, type RefObject } from "react";
import { createTrail, type Trail } from "../internal/throw";

/** Movement before it counts as a drag, in px. */
const SLOP = 8;

interface Drag {
  id: number;
  x: number;
  y: number;
  by: number;
  on: boolean;
  trail: Trail;
}

export function useSwipe(ref: RefObject<HTMLElement | null>, go: (by: -1 | 1) => boolean) {
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);

  const end = (event: PointerEvent<HTMLElement>, cancelled: boolean): void => {
    const now = drag.current;
    const el = ref.current;
    if (!now || !el || event.pointerId !== now.id) return;
    drag.current = null;
    if (!now.on) return;
    el.removeAttribute("data-anwyn-dragging");
    el.style.removeProperty("--anwyn-date-drag");
    const speed = now.trail.speed(event.timeStamp);
    const far = Math.abs(now.by) > el.clientWidth * 0.3;
    const flung = Math.abs(speed) > 300 && Math.sign(speed) === Math.sign(now.by);
    if (cancelled || !(far || flung)) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    go(now.by < 0 !== rtl ? 1 : -1);
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>): void => {
      dragged.current = false;
      if (event.button !== 0 || !event.isPrimary) return;
      const { pointerId: id, clientX: x, clientY: y, timeStamp } = event;
      drag.current = { id, x, y, by: 0, on: false, trail: createTrail(timeStamp) };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>): void => {
      const now = drag.current;
      const el = ref.current;
      if (!now || !el || event.pointerId !== now.id) return;
      const x = event.clientX - now.x;
      if (!now.on) {
        // Let go outside before it became a drag.
        if (event.buttons === 0) drag.current = null;
        if (Math.abs(x) < SLOP || Math.abs(x) < Math.abs(event.clientY - now.y)) return;
        now.on = dragged.current = true;
        el.setAttribute("data-anwyn-dragging", "");
        if ("setPointerCapture" in el) el.setPointerCapture(now.id);
      }
      now.by = x;
      now.trail.add(event.timeStamp, x);
      el.style.setProperty("--anwyn-date-drag", `${x}px`);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>): void => end(event, false),
    onPointerCancel: (event: PointerEvent<HTMLElement>): void => end(event, true),
    // A drag that ends on a day hasn't chosen it.
    onClickCapture: (event: { stopPropagation: () => void; detail: number }): void => {
      if (dragged.current && event.detail > 0) event.stopPropagation();
      dragged.current = false;
    },
  };
}
