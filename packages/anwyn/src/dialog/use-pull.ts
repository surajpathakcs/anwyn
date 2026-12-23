// Pulling a drawer closed by its header, with a finger, a pen or a mouse.
import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useLatest } from "../internal/ref";
import { clamp } from "../internal/math";
import { createTrail, leaves } from "../internal/throw";
import { give } from "./fold";
import type { DialogSide } from "./types";

export function usePull(dialog: RefObject<HTMLDialogElement | null>, side: DialogSide, onClose: () => void) {
  const pulling = useRef<AbortController | null>(null);
  const close = useLatest(onClose);
  useEffect(() => () => pulling.current?.abort(), []);

  return (event: PointerEvent<HTMLElement>): void => {
    const el = dialog.current;
    const onControl = event.target instanceof Element && event.target.closest("button, a, input");
    if (event.button !== 0 || !el || pulling.current || onControl) return;
    const { pointerId, currentTarget: head } = event;
    const along = (e: { clientX: number; clientY: number }): number => (side === "right" ? e.clientX : e.clientY);
    const size = side === "right" ? el.offsetWidth : el.offsetHeight;
    const start = along(event);
    const trail = createTrail(event.timeStamp);
    let by = 0;
    const stop = new AbortController();
    pulling.current = stop;
    head.setPointerCapture(pointerId);
    el.setAttribute("data-pulling", "");

    const onMove = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pointerId) return;
      by = along(e) - start;
      trail.add(e.timeStamp, by);
      const shown = give(by);
      el.style.translate = side === "right" ? `${shown}px 0px` : `0px ${shown}px`;
      el.style.setProperty("--anwyn-dialog-shown", String(1 - clamp(by / size)));
    };
    const finish = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== pointerId) return;
      stop.abort();
      pulling.current = null;
      el.removeAttribute("data-pulling");
      el.style.removeProperty("--anwyn-dialog-shown");
      // Home first, always: if it's to leave, that takes over from here before anything is drawn.
      const from = getComputedStyle(el).translate;
      el.style.translate = "";
      if (!prefersReducedMotion())
        el.animate(
          { translate: [from, "0px 0px"] },
          { id: "anwyn-dialog", duration: 420, easing: "cubic-bezier(0.25, 1.1, 0.35, 1)" },
        );
      if (e.type === "pointerup" && leaves(by, trail.speed(e.timeStamp), size)) close.current();
    };
    head.addEventListener("pointermove", onMove, { signal: stop.signal });
    head.addEventListener("pointerup", finish, { signal: stop.signal });
    head.addEventListener("pointercancel", finish, { signal: stop.signal });
  };
}
