// Where edges of one Resizable inside another meet, both can be pulled. They tell each other by an event.
import { EDGE } from "./dom";

export const GRAB = "anwyn-resize-grab";

/** How near to an edge counts as on it: a mouse, a finger (px). */
const REACH = { mouse: 8, touch: 20 };

/** The edges of other Resizables around or inside this one that also lie under the pointer. */
export function crossed(edge: Element, x: number, y: number, touch: boolean): HTMLElement[] {
  const reach = touch ? REACH.touch : REACH.mouse;
  let outer = edge.parentElement;
  for (let up = outer; up; up = up.parentElement?.closest<HTMLElement>(".anwyn-resize") ?? null) outer = up;
  if (!outer) return [];
  return [...outer.querySelectorAll<HTMLElement>(`.${EDGE}`)].filter((other) => {
    if (other.parentElement === edge.parentElement) return false;
    const { left, right, top, bottom } = other.getBoundingClientRect();
    return x >= left - reach && x <= right + reach && y >= top - reach && y <= bottom + reach;
  });
}
