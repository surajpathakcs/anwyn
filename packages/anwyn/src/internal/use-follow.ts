import { useCallback, useEffect, useRef } from "react";

type Move = (event: PointerEvent) => void;
type End = (event: PointerEvent, cancelled: boolean) => void;

/**
 * Follows one pointer from its press to its release, wherever it goes. A quick flick is off a small control by its
 * first move, so the control itself never hears it.
 */
export function useFollow(): (id: number, move: Move, end: End) => void {
  const press = useRef<AbortController | null>(null);
  useEffect(() => () => press.current?.abort(), []);

  return useCallback((id, move, end) => {
    press.current?.abort();
    const stop = new AbortController();
    press.current = stop;
    const { signal } = stop;
    const over = (event: PointerEvent, cancelled: boolean): void => {
      if (event.pointerId !== id) return;
      stop.abort();
      end(event, cancelled);
    };
    const onMove = (event: PointerEvent): void => {
      if (event.pointerId !== id) return;
      // Let go over an iframe, which keeps the release to itself.
      if (event.buttons === 0) over(event, true);
      else move(event);
    };
    window.addEventListener("pointermove", onMove, { signal });
    window.addEventListener("pointerup", (event) => over(event, false), { signal });
    window.addEventListener("pointercancel", (event) => over(event, true), { signal });
  }, []);
}
