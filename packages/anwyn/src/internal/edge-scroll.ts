// Scrolling while something is held near an edge.
import { clamp } from "./math";

/** How near an edge it starts to scroll (px), and how fast at most (px/s). */
export const EDGE = 56;
const SPEED = 900;

/** How fast to scroll (px/s) for something held at `at`, between two edges. Negative goes back. */
export const edgeSpeed = (at: number, start: number, end: number): number =>
  (clamp((at - (end - EDGE)) / EDGE) - clamp((start + EDGE - at) / EDGE)) * SPEED;

export type Nudge = (el: Element, axis: "x" | "y", by: number) => boolean;

/**
 * Scrolls an element by any part of a pixel: what a browser would round away is kept for the next frame.
 * True while there is further to go that way.
 */
export function createNudge(): Nudge {
  const kept = { x: 0, y: 0 };
  let last: Element | null = null;
  return (el, axis, by) => {
    if (el !== last) kept.x = kept.y = 0;
    last = el;
    const side = axis === "x" ? "scrollLeft" : "scrollTop";
    const room = axis === "x" ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
    // Right to left, sideways runs from 0 down.
    const at = Math.abs(el[side]);
    const onwards = el[side] < 0 || (axis === "x" && getComputedStyle(el).direction === "rtl") ? -by : by;
    if (by === 0 || (onwards > 0 ? at >= room - 1 : at <= 0)) {
      kept[axis] = 0;
      return false;
    }
    const whole = Math.trunc(kept[axis] + by);
    kept[axis] += by - whole;
    if (whole !== 0) el.scrollBy({ [axis === "x" ? "left" : "top"]: whole, behavior: "instant" });
    return true;
  };
}
