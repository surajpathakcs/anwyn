// Pulled about by hand, and home again when let go. A finger holds for a moment first, so that it can scroll the page.
import { createLoop } from "../internal/loop";
import { prefersReducedMotion } from "../internal/media";
import { press } from "../internal/press";
import { scaleOf } from "./moving";
import { spring, type Spring } from "./sway";

/** It gets harder the further it goes (px). */
const GIVE = 460;
const EDGE = 8;

export function makePullable(el: HTMLElement): () => void {
  const x: Spring = { at: 0, speed: 0 };
  const y: Spring = { at: 0, speed: 0 };
  let held = false;
  let callOff = (): void => {};

  const put = (): void => {
    el.style.translate = x.at || y.at ? `${x.at.toFixed(2)}px ${y.at.toFixed(2)}px` : "";
  };
  const loop = createLoop({
    step: (dt) => {
      if (held) return false;
      const goes = [spring(x, 0, dt, 12, 0.55), spring(y, 0, dt, 12, 0.55)].some(Boolean);
      put();
      return goes;
    },
  });

  const onDown = (event: PointerEvent): void => {
    if (event.button !== 0 || !event.isPrimary || held) return;
    // What can be written in, or slides itself, is left alone.
    if ((event.target as Element).closest("input, textarea, select, [contenteditable]")) return;
    callOff();
    let from = { x: 0, y: 0 };
    let room = { left: 0, right: 0 };
    let scale = 1;
    callOff = press(event, {
      lift(px, py) {
        held = true;
        el.dataset.anwynHeld = "";
        // The hand goes by the screen's pixels, the node by those of whatever it's in.
        scale = scaleOf(el.closest<HTMLElement>(".anwyn-links") ?? el);
        const [goneX, goneY] = [x.at * scale, y.at * scale];
        from = { x: px - goneX, y: py - goneY };
        const { left, right } = el.getBoundingClientRect();
        // Never past the edge of the page, which would make it scroll sideways.
        room = { left: goneX - left + EDGE, right: goneX + document.documentElement.clientWidth - right - EDGE };
      },
      move(px, py) {
        const dx = px - from.x;
        const dy = py - from.y;
        const give = 1 / (1 + Math.hypot(dx, dy) / GIVE);
        x.at = Math.max(Math.min(0, room.left), Math.min(Math.max(0, room.right), dx * give)) / scale;
        y.at = (dy * give) / scale;
        x.speed = y.speed = 0;
        put();
      },
      end() {
        held = false;
        delete el.dataset.anwynHeld;
        if (prefersReducedMotion()) {
          x.at = y.at = 0;
          put();
        } else loop.wake();
      },
    });
  };
  el.addEventListener("pointerdown", onDown);
  return () => {
    el.removeEventListener("pointerdown", onDown);
    callOff();
    loop.dispose();
    el.style.translate = "";
    delete el.dataset.anwynHeld;
  };
}
