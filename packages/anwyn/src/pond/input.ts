/** The pointer on the water: a wake of small ripples behind a moving one, a stone for a tap or click. */

import type { Control } from "./types";

const INTERACTIVE = "a, button, input, select, textarea, label, [contenteditable]";

export interface PointerOptions {
  root: HTMLElement;
  content: HTMLElement | null;
  still: boolean;
  hasWater: () => boolean;
  /** Lands a drop at a position in CSS px. */
  dropPx: (x: number, y: number, radius: number, depth: number) => void;
  stone: (x: number, y: number) => void;
}

export function createPointerInput({
  root,
  content,
  still,
  hasWater,
  dropPx,
  stone,
}: PointerOptions): Pick<Control, "move" | "down" | "up" | "leave"> {
  let lastX = 0;
  let lastY = 0;
  let lastT = -1;
  let downX = 0;
  let downY = 0;
  let downT = -1;
  return {
    move(e) {
      if (still || !hasWater()) return;
      const r = root.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (lastT < 0) {
        lastX = x;
        lastY = y;
        lastT = e.timeStamp;
        return;
      }
      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) return;
      const v = dist / Math.max(0.25, (e.timeStamp - lastT) / (1000 / 60));
      const depth = Math.min(60, 12 + 3 * v);
      const n = Math.min(24, Math.floor(dist / 6));
      for (let k = 1; k <= n; k++) dropPx(lastX + (dx / dist) * 6 * k, lastY + (dy / dist) * 6 * k, 6, depth);
      if (dist / 6 > n + 18) {
        lastX = x;
        lastY = y;
      } else {
        lastX += (dx / dist) * 6 * n;
        lastY += (dy / dist) * 6 * n;
      }
      lastT = e.timeStamp;
    },
    down(e) {
      if (still || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      downX = e.clientX;
      downY = e.clientY;
      downT = e.timeStamp;
    },
    up(e) {
      if (still || downT < 0) return;
      const tap = Math.hypot(e.clientX - downX, e.clientY - downY) <= 8 && e.timeStamp - downT <= 400;
      downT = -1;
      if (e.pointerType !== "mouse") lastT = -1;
      if (!tap) return;
      if (content && e.target instanceof Element) {
        const hit = e.target.closest(INTERACTIVE);
        if (hit && content.contains(hit)) return; // let links and controls work
      }
      const r = root.getBoundingClientRect();
      stone(e.clientX - r.left, e.clientY - r.top);
    },
    leave() {
      lastT = -1;
      downT = -1;
    },
  };
}
