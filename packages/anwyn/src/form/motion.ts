// The glides: a width, a height, and a step arriving from its side. No React.
import { prefersReducedMotion } from "../internal/media";

const ID = "anwyn-form";
const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";
/** For the form itself, which is in view already: it gathers speed, and lands softly. */
const SOFT = "cubic-bezier(0.4, 0, 0.1, 1)";

const moves = (el: Element): boolean => "getAnimations" in el && !prefersReducedMotion();

export const running = (el: Element): Animation[] =>
  "getAnimations" in el ? el.getAnimations().filter((animation) => animation.id === ID) : [];

/** From the size it was to the size it now wants to be. */
export function glide(el: HTMLElement, side: "width" | "height", from: number, duration: number): void {
  for (const animation of running(el)) animation.cancel();
  const to = el.getBoundingClientRect()[side];
  if (!moves(el) || !from || !to || Math.abs(from - to) < 0.5) return;
  const clip = side === "height" ? { overflow: "clip" } : {};
  el.animate(
    [
      { [side]: `${from}px`, ...clip },
      { [side]: `${to}px`, ...clip },
    ],
    { id: ID, duration, easing: side === "height" ? SOFT : EASE },
  );
}

/** In from 32px towards the side it lies on: 1 is after, -1 before. */
export function arrive(el: HTMLElement, way: 1 | -1): void {
  if (!moves(el)) return;
  const sign = getComputedStyle(el).direction === "rtl" ? -way : way;
  el.animate(
    [
      { translate: `${sign * 32}px 0`, opacity: 0 },
      { translate: "0 0", opacity: 1 },
    ],
    { id: ID, duration: 320, easing: EASE },
  );
}
