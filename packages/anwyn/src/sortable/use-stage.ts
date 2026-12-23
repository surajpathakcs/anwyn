// The list and what stands in for it when it's empty are seldom the same height: this moves between the two.
import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";

export function useStage(stage: RefObject<HTMLElement | null>, empty: boolean): void {
  const last = useRef<{ height: number; empty: boolean } | null>(null);
  const moving = useRef<Animation | null>(null);

  // After every render, so the height to start from is never an old one.
  useIsoLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const before = last.current;
    if (before && before.empty !== empty && !prefersReducedMotion()) {
      // Changed its mind half way: go on from the height it's drawn at.
      const from = moving.current?.playState === "running" ? el.offsetHeight : before.height;
      moving.current?.cancel();
      const to = el.offsetHeight;
      moving.current = el.animate(
        { height: [`${from}px`, `${to}px`] },
        { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
      );
      last.current = { height: to, empty };
    } else if (moving.current?.playState !== "running") {
      last.current = { height: el.offsetHeight, empty };
    }
  });
}
