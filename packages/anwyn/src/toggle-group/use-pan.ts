// Lets a mouse drag a list that is too long for its place. A finger scrolls it anyway.
import { useRef, type MouseEvent, type PointerEvent } from "react";
import { useFollow } from "../internal/use-follow";
import { LATE, SLOP } from "./use-along";

interface PanHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
}

export function usePan(): PanHandlers {
  const ended = useRef(-Infinity);
  const follow = useFollow();
  return {
    onPointerDown(event) {
      ended.current = -Infinity;
      const list = event.currentTarget;
      if (event.button !== 0 || event.pointerType === "touch" || list.scrollWidth <= list.clientWidth) return;
      const from = event.clientX;
      const start = list.scrollLeft;
      let panned = false;
      follow(
        event.pointerId,
        ({ clientX }) => {
          if (!panned && Math.abs(clientX - from) < SLOP) return;
          panned = true;
          list.scrollTo({ left: start + from - clientX, behavior: "instant" });
        },
        (up) => {
          if (panned) ended.current = up.timeStamp;
        },
      );
    },
    onClickCapture(event) {
      // The click that ends a drag isn't a press.
      if (event.detail === 0 || event.timeStamp - ended.current >= LATE) return;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
