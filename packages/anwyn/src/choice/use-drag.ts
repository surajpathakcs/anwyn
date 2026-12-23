import { useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { dragged, lands } from "./drag";

interface Grip {
  id: number;
  x: number;
  was: boolean;
  travel: number;
  sign: number;
  at: number;
  moved: boolean;
}

export interface DragHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

/** Lets the thumb be dragged. A plain click is left to the label, so it works before any script has run. */
export function useDrag(input: RefObject<HTMLInputElement | null>): DragHandlers {
  const grip = useRef<Grip | null>(null);
  const swallow = useRef(false);

  const release = (face: HTMLElement): Grip | null => {
    const held = grip.current;
    grip.current = null;
    face.removeAttribute("data-anwyn-held");
    face.style.removeProperty("--anwyn-switch-at");
    return held;
  };

  return {
    onPointerDown(event) {
      swallow.current = false;
      const box = input.current;
      if (!box || box.disabled || event.button !== 0) return;
      const face = event.currentTarget;
      grip.current = {
        id: event.pointerId,
        x: event.clientX,
        was: box.checked,
        // The face is 2.75 wide and the thumb travels 1.125 of it.
        travel: face.offsetWidth * (1.125 / 2.75),
        sign: getComputedStyle(face).direction === "rtl" ? -1 : 1,
        at: box.checked ? 1 : 0,
        moved: false,
      };
    },
    onPointerMove(event) {
      const held = grip.current;
      if (held?.id !== event.pointerId) return;
      // Let go somewhere else before it became a drag, so no pointerup came here.
      if (event.buttons === 0) {
        release(event.currentTarget);
        return;
      }
      const face = event.currentTarget;
      const dx = (event.clientX - held.x) * held.sign;
      if (!held.moved) {
        if (Math.abs(dx) < 3) return;
        held.moved = true;
        if ("setPointerCapture" in face) face.setPointerCapture(event.pointerId);
      }
      held.at = dragged(held.was, dx, held.travel);
      face.setAttribute("data-anwyn-held", "");
      face.style.setProperty("--anwyn-switch-at", String(held.at));
    },
    onPointerUp(event) {
      if (grip.current?.id !== event.pointerId) return;
      const held = release(event.currentTarget);
      if (!held?.moved) return;
      swallow.current = true;
      if (lands(held.at, held.was) !== input.current?.checked) input.current?.click();
    },
    onPointerCancel(event) {
      release(event.currentTarget);
    },
    onClick(event) {
      // The click that ends a drag would undo it.
      if (swallow.current) event.preventDefault();
      swallow.current = false;
    },
  };
}
