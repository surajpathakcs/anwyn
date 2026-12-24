// Reads and moves a scroller one way at a time, whichever side it starts from. No React.
import type { Reach } from "./measure";

export type Way = "x" | "y";

export function reachOf(el: HTMLElement, way: Way): Reach {
  // From right to left it counts down from 0.
  return way === "y"
    ? { view: el.clientHeight, total: el.scrollHeight, at: el.scrollTop }
    : { view: el.clientWidth, total: el.scrollWidth, at: Math.abs(el.scrollLeft) };
}

export function goTo(el: HTMLElement, way: Way, at: number, behavior: ScrollBehavior = "instant"): void {
  const rtl = way === "x" && getComputedStyle(el).direction === "rtl";
  el.scrollTo({ [way === "y" ? "top" : "left"]: rtl ? -at : at, behavior });
}
