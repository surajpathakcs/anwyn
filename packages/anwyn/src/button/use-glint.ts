// The light on the button's edge follows the mouse: two CSS variables, written straight to the element.
import { useMemo, type PointerEvent } from "react";

type Handler<T> = (event: PointerEvent<T>) => void;

/** Handlers for the element, each calling the user's own first. */
export function useGlint<T extends HTMLElement>(
  onPointerEnter: Handler<T> | undefined,
  onPointerMove: Handler<T> | undefined,
): { onPointerEnter: Handler<T>; onPointerMove: Handler<T> } {
  return useMemo(() => {
    let left = 0;
    let top = 0;
    const place = (event: PointerEvent<T>): void => {
      if (event.pointerType !== "mouse") return;
      const { style } = event.currentTarget;
      style.setProperty("--anwyn-button-x", `${Math.round(event.clientX - left)}px`);
      style.setProperty("--anwyn-button-y", `${Math.round(event.clientY - top)}px`);
    };
    return {
      onPointerEnter(event) {
        onPointerEnter?.(event);
        ({ left, top } = event.currentTarget.getBoundingClientRect());
        place(event);
      },
      onPointerMove(event) {
        onPointerMove?.(event);
        place(event);
      },
    };
  }, [onPointerEnter, onPointerMove]);
}
