import { useEffect, type RefObject } from "react";
import { observeInView } from "../internal/in-view";
import { createLoop } from "../internal/loop";
import { clamp, damp } from "../internal/math";

/** Turns a frame a little towards the mouse, wherever on the page that is: `--lean-x` and `--lean-y`, -1 to 1. */
export function useLean(ref: RefObject<HTMLElement | null>, on: boolean): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || !on || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let [x, y, toX, toY] = [0, 0, 0, 0];
    const loop = createLoop({
      target: el,
      step: (dt) => {
        x = damp(x, toX, 5, dt);
        y = damp(y, toY, 5, dt);
        el.style.setProperty("--lean-x", x.toFixed(4));
        el.style.setProperty("--lean-y", y.toFixed(4));
        return Math.abs(toX - x) + Math.abs(toY - y) > 0.001;
      },
    });
    const move = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      const { left, top, width, height } = el.getBoundingClientRect();
      toX = clamp((event.clientX - left - width / 2) / (window.innerWidth / 2), -1, 1);
      toY = clamp((event.clientY - top - height / 2) / (window.innerHeight / 2), -1, 1);
      loop.wake();
    };
    const stopMoving = (): void => window.removeEventListener("pointermove", move);
    const unsee = observeInView(el, (seen) => {
      stopMoving();
      if (seen) window.addEventListener("pointermove", move, { passive: true });
    });
    return () => {
      unsee();
      stopMoving();
      loop.dispose();
      el.style.removeProperty("--lean-x");
      el.style.removeProperty("--lean-y");
    };
  }, [ref, on]);
}
