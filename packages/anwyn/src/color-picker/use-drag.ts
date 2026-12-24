// A press anywhere on the square or a rail calls its thumb, which then follows until it's let go.
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { clamp } from "../internal/math";
import { useFollow } from "../internal/use-follow";

interface Options {
  /** Where the pointer is, 0 to 1 from the left and from the top. */
  onPlace: (x: number, y: number) => void;
  onEnd: () => void;
  onCancel: () => void;
}

export interface Drag {
  /** What holds the thumb, if anything does. */
  heldBy: "finger" | "mouse" | undefined;
  /** For the pad. What the thumb travels in is its child with data-anwyn-lane, or the pad itself. */
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  /** Escape: puts the thumb back. False if nothing was held. */
  drop: () => boolean;
}

export function useDrag({ onPlace, onEnd, onCancel }: Options): Drag {
  const follow = useFollow();
  const [heldBy, setHeldBy] = useState<Drag["heldBy"]>();
  const held = useRef(false);

  const over = (): void => {
    held.current = false;
    setHeldBy(undefined);
  };

  return {
    heldBy,
    drop: () => {
      if (!held.current) return false;
      over();
      onCancel();
      return true;
    },
    onPointerDown: (event) => {
      const pad = event.currentTarget;
      const thumb = pad.querySelector<HTMLInputElement>('input[tabindex="0"]');
      // By its own prop, or by a fieldset around it.
      const isOff = (): boolean => thumb?.matches(":disabled") ?? false;
      if (event.button !== 0 || held.current || isOff()) return;
      event.preventDefault(); // or it would select the words around it, and take the focus from the thumb
      const lane = pad.querySelector("[data-anwyn-lane]") ?? pad;
      const box = lane.getBoundingClientRect();
      const place = (x: number, y: number): void =>
        onPlace(clamp((x - box.left) / (box.width || 1)), clamp((y - box.top) / (box.height || 1)));

      held.current = true;
      setHeldBy(event.pointerType === "mouse" ? "mouse" : "finger");
      if ("setPointerCapture" in pad) pad.setPointerCapture(event.pointerId);
      thumb?.setAttribute("data-anwyn-pointed", "");
      thumb?.focus({ preventScroll: true });
      place(event.clientX, event.clientY);
      follow(
        event.pointerId,
        (move) => {
          if (!held.current) return;
          if (!isOff()) place(move.clientX, move.clientY);
          else {
            over();
            onCancel();
          }
        },
        (_, cancelled) => {
          if (!held.current) return;
          over();
          if (cancelled || isOff()) onCancel();
          else onEnd();
        },
      );
    },
  };
}
