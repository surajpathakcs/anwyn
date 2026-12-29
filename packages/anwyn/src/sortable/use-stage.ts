// A row more or less, or what stands in for the list when it's empty, is another height: this moves between them, so
// what's below doesn't jump.
import { useRef, type RefObject } from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { SETTLE } from "./glide";

export function useStage(stage: RefObject<HTMLElement | null>, count: number): void {
  const last = useRef<{ height: number; count: number } | null>(null);
  const moving = useRef<Animation | null>(null);

  // After every render, so the height to start from is never an old one.
  useIsoLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const before = last.current;
    if (before && before.count !== count && !prefersReducedMotion()) {
      // Changed its mind half way: go on from the height it's drawn at.
      const from = moving.current?.playState === "running" ? el.offsetHeight : before.height;
      moving.current?.cancel();
      const to = el.offsetHeight;
      moving.current = el.animate({ height: [`${from}px`, `${to}px`] }, SETTLE);
      last.current = { height: to, count };
    } else if (moving.current?.playState !== "running") {
      last.current = { height: el.offsetHeight, count };
    }
  });
}
