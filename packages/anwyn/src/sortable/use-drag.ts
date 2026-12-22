// Moving a row by its handle, with a mouse, a finger or a pen.
import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { useLatest } from "../internal/ref";
import { createDrag, type Drag } from "./drag";

/** `onDrop` gets the drag to end, once it has measured, and whether the row stays where it was let go. */
export function useDrag(list: RefObject<HTMLElement | null>, onDrop: (drag: Drag, keep: boolean) => void) {
  const current = useRef<{ drag: Drag; stop: AbortController } | null>(null);
  const drop = useLatest(onDrop);
  useEffect(
    () => () => {
      current.current?.stop.abort();
      current.current?.drag.end();
      current.current = null;
    },
    [],
  );

  return (event: PointerEvent<HTMLElement>, index: number): void => {
    if (event.button !== 0 || !list.current || current.current) return;
    const handle: HTMLElement = event.currentTarget;
    const { pointerId } = event;
    const drag = createDrag(list.current, index, event.clientY);
    const stop = new AbortController();
    current.current = { drag, stop };
    handle.setPointerCapture(pointerId);

    const finish = (keep: boolean): void => {
      stop.abort();
      current.current = null;
      drop.current(drag, keep);
    };
    const listen = (type: "pointermove" | "pointerup" | "pointercancel", act: (y: number) => void): void => {
      const mine = (e: globalThis.PointerEvent): void => {
        if (e.pointerId === pointerId) act(e.clientY);
      };
      handle.addEventListener(type, mine, { signal: stop.signal });
    };
    listen("pointermove", (y) => drag.move(y));
    listen("pointerup", () => finish(true));
    listen("pointercancel", () => finish(false));
  };
}
