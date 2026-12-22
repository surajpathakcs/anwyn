// Animates every change of order, whoever makes it.
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { drawnAt, glide, layoutOf } from "./glide";

export interface Glide {
  /** Call it just before changing the order, so rows glide from where they're drawn, not from where they lay. */
  measure: () => void;
  /** Glides the rows home from where they were measured, when the order stays as it was. */
  settle: () => void;
}

export function useGlide(list: RefObject<HTMLElement | null>, order: string): Glide {
  const before = useRef<ReadonlyMap<string, number> | null>(null);

  useIsoLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (before.current) glide(el, before.current);
    before.current = layoutOf(el);
  }, [list, order]);

  return {
    measure() {
      if (list.current) before.current = drawnAt(list.current);
    },
    settle() {
      if (!list.current || !before.current) return;
      glide(list.current, before.current);
      before.current = layoutOf(list.current);
    },
  };
}
