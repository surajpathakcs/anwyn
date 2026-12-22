// Pulls an element toward a nearby mouse on a spring. No React.
import { createLoop } from "../internal/loop";
import { atRest, lean, pull } from "./spring";

export interface Magnet {
  dispose: () => void;
}

export function createMagnet(el: HTMLElement, options: () => { strength: number; reach: number }): Magnet {
  const spring = atRest();
  let target = { x: 0, y: 0 };

  const loop = createLoop({
    target: el,
    step(dt) {
      const moving = pull(spring, target.x, target.y, dt);
      const { x, y } = spring;
      el.style.setProperty("--anwyn-button-lean-x", `${x.toFixed(2)}px`);
      el.style.setProperty("--anwyn-button-lean-y", `${y.toFixed(2)}px`);
      return moving;
    },
  });
  const aim = (to: { x: number; y: number }): void => {
    if (to.x === target.x && to.y === target.y) return;
    target = to;
    loop.wake();
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse") return;
    const box = el.getBoundingClientRect();
    const { strength, reach } = options();
    // Measured from where the button lives, not from where it has been pulled to.
    const dx = event.clientX - (box.left + box.width / 2 - spring.x);
    const dy = event.clientY - (box.top + box.height / 2 - spring.y);
    aim(lean(dx, dy, box, strength, reach));
  };
  const onLeave = (): void => aim({ x: 0, y: 0 });

  document.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  return {
    dispose() {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      loop.dispose();
      el.style.removeProperty("--anwyn-button-lean-x");
      el.style.removeProperty("--anwyn-button-lean-y");
    },
  };
}
