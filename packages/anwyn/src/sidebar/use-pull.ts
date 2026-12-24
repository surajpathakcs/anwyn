// Pulling the drawer closed, back towards its own side.
import { useEffect, useRef, type PointerEvent } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useLatest } from "../internal/ref";
import { createTrail, leaves } from "../internal/throw";

/** How far it goes before it's a pull and not a press. */
const SLOP = 8;

export function usePull(onClose: () => void): (event: PointerEvent<HTMLElement>) => void {
  const pulling = useRef<AbortController | null>(null);
  const close = useLatest(onClose);
  useEffect(() => () => pulling.current?.abort(), []);

  return (event) => {
    if (event.button !== 0 || pulling.current) return;
    const { pointerId, currentTarget: panel, clientX, clientY } = event;
    const towards = getComputedStyle(panel).direction === "rtl" ? 1 : -1;
    const trail = createTrail(event.timeStamp);
    const stop = new AbortController();
    pulling.current = stop;
    let engaged = false;
    let by = 0;

    const onMove = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pointerId) return;
      const along = (e.clientX - clientX) * towards;
      if (!engaged) {
        if (along < SLOP || along < Math.abs(e.clientY - clientY)) return;
        engaged = true;
        panel.setPointerCapture(pointerId);
      }
      by = Math.max(0, along);
      trail.add(e.timeStamp, by);
      panel.style.translate = `${by * towards}px 0`;
    };
    const finish = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pointerId) return;
      stop.abort();
      pulling.current = null;
      if (!engaged) return;
      if (e.type === "pointerup" && leaves(by, trail.speed(e.timeStamp), panel.offsetWidth)) {
        close.current(); // it leaves from where it was let go
        return;
      }
      const from = panel.style.translate;
      panel.style.translate = "";
      if (!prefersReducedMotion())
        panel.animate({ translate: [from, "0px 0px"] }, { duration: 260, easing: "ease-out" });
    };
    window.addEventListener("pointermove", onMove, { signal: stop.signal });
    window.addEventListener("pointerup", finish, { signal: stop.signal });
    window.addEventListener("pointercancel", finish, { signal: stop.signal });
  };
}
