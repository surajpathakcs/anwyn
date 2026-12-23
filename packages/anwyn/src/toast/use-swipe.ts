// Swiping a message away to either side, with a finger, a pen or a mouse.
import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { useLatest } from "../internal/ref";
import { createTrail, leaves } from "../internal/throw";

export function useSwipe(face: RefObject<HTMLElement | null>, onAway: () => void) {
  const swiping = useRef<AbortController | null>(null);
  const away = useLatest(onAway);
  useEffect(() => () => swiping.current?.abort(), []);

  return (event: PointerEvent<HTMLElement>): void => {
    const el = face.current;
    const onControl = event.target instanceof Element && event.target.closest("button, a");
    if (event.button !== 0 || !el || swiping.current || onControl) return;
    const { pointerId, clientX } = event;
    const trail = createTrail(event.timeStamp);
    const stop = new AbortController();
    let by = 0;
    swiping.current = stop;
    el.setPointerCapture(pointerId);
    el.setAttribute("data-swiping", "");

    const onMove = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pointerId) return;
      by = e.clientX - clientX;
      trail.add(e.timeStamp, by);
      el.style.translate = `${by}px`;
      el.style.opacity = String(1 - Math.min(0.6, Math.abs(by) / el.offsetWidth));
    };
    const finish = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pointerId) return;
      stop.abort();
      swiping.current = null;
      el.removeAttribute("data-swiping");
      const side = Math.sign(by);
      const gone = e.type === "pointerup" && leaves(by * side, trail.speed(e.timeStamp) * side, el.offsetWidth);
      // The stylesheet carries it from here, home or on out.
      el.style.translate = gone ? `${side * 110}%` : "";
      el.style.opacity = gone ? "0" : "";
      if (gone) away.current();
    };
    el.addEventListener("pointermove", onMove, { signal: stop.signal });
    el.addEventListener("pointerup", finish, { signal: stop.signal });
    el.addEventListener("pointercancel", finish, { signal: stop.signal });
  };
}
