import { useMemo, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";

interface Glide {
  /** Just before a change: notes the height it has now, also halfway through a glide. */
  note: () => void;
  /** Just after it: glides from there to the new height. */
  play: () => void;
}

export function useGlide(el: RefObject<HTMLElement | null>): Glide {
  const from = useRef<number | null>(null);
  const moving = useRef<Animation | null>(null);
  return useMemo(
    () => ({
      note() {
        from.current = el.current?.getBoundingClientRect().height ?? null;
      },
      play() {
        const start = from.current;
        from.current = null;
        const card = el.current;
        if (!card || start === null || !("animate" in card) || prefersReducedMotion()) return;
        moving.current?.cancel();
        const end = card.offsetHeight;
        if (Math.abs(end - start) < 1) return;
        moving.current = card.animate(
          { height: [`${start}px`, `${end}px`] },
          { duration: 340, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
        );
      },
    }),
    [el],
  );
}
