import { useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { useFollow } from "../internal/use-follow";
import { dragged, lands } from "./drag";

interface Grip {
  x: number;
  was: boolean;
  travel: number;
  sign: number;
  at: number;
  moved: boolean;
}

export interface DragHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

/** Lets the thumb be dragged. A plain click is left to the label, so it works before any script has run. */
export function useDrag(input: RefObject<HTMLInputElement | null>): DragHandlers {
  const swallow = useRef(false);
  const follow = useFollow();

  return {
    onPointerDown(event) {
      swallow.current = false;
      const box = input.current;
      if (!box || box.disabled || event.button !== 0) return;
      const face = event.currentTarget;
      const held: Grip = {
        x: event.clientX,
        was: box.checked,
        // The face is 2.75 wide and the thumb travels 1.125 of it.
        travel: face.offsetWidth * (1.125 / 2.75),
        sign: getComputedStyle(face).direction === "rtl" ? -1 : 1,
        at: box.checked ? 1 : 0,
        moved: false,
      };
      const move = ({ clientX, pointerId }: globalThis.PointerEvent): void => {
        const dx = (clientX - held.x) * held.sign;
        if (!held.moved) {
          if (Math.abs(dx) < 3) return;
          held.moved = true;
          if ("setPointerCapture" in face) face.setPointerCapture(pointerId);
        }
        held.at = dragged(held.was, dx, held.travel);
        face.setAttribute("data-anwyn-held", "");
        face.style.setProperty("--anwyn-switch-at", String(held.at));
      };
      follow(event.pointerId, move, (_, cancelled) => {
        face.removeAttribute("data-anwyn-held");
        face.style.removeProperty("--anwyn-switch-at");
        if (cancelled || !held.moved) return;
        swallow.current = true;
        if (lands(held.at, held.was) !== box.checked) box.click();
      });
    },
    onClick(event) {
      // The click that ends a drag would undo it.
      if (swallow.current) event.preventDefault();
      swallow.current = false;
    },
  };
}
