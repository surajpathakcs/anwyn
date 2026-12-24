import { useEffect, useRef, type PointerEvent, type RefObject } from "react";

const STEP = 8;

/** Dragging sideways on the label, or on the number while it isn't being typed in, turns it like a dial. */
export function useScrub(
  input: RefObject<HTMLInputElement | null>,
  move: (count: number) => void,
): { onPointerDown: (event: PointerEvent<HTMLElement>) => void; dragged: () => boolean } {
  const end = useRef<(() => void) | null>(null);
  const moved = useRef(false);
  const latest = useRef(move);
  useEffect(() => {
    latest.current = move;
  });
  useEffect(() => () => end.current?.(), []);

  const onPointerDown = (event: PointerEvent<HTMLElement>): void => {
    const el = input.current;
    const target = event.currentTarget;
    moved.current = false;
    if (!el || el.disabled || el.readOnly || event.button !== 0) return;
    if (target === el && document.activeElement === el) return;
    // Focus waits until we know this was a press and not a drag.
    event.preventDefault();
    end.current?.();
    const id = event.pointerId;
    const way = getComputedStyle(target).direction === "rtl" ? -1 : 1;
    let from = event.clientX;

    const onMove = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== id) return;
      const steps = Math.trunc((e.clientX - from) / STEP);
      if (!steps) return;
      moved.current = true;
      from += steps * STEP;
      latest.current(steps * way * (e.shiftKey ? 10 : 1));
    };
    const stop = (): void => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", stop);
      end.current = null;
    };
    const onUp = (e: globalThis.PointerEvent): void => {
      if (e.pointerId !== id) return;
      stop();
      if (!moved.current && target === el) el.focus();
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", stop);
    end.current = stop;
  };

  return { onPointerDown, dragged: () => moved.current };
}
