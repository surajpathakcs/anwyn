// Scrolls whatever holds the tree while something is carried near its edge. No React.
import { createNudge, edgeSpeed } from "../internal/edge-scroll";

const scrolls = (el: Element): boolean =>
  el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY);

/** What could scroll, from the tree outwards. The page itself comes last. */
function holders(root: HTMLElement): Element[] {
  const found: Element[] = [];
  for (let el: Element | null = root; el && el !== document.body; el = el.parentElement)
    if (scrolls(el)) found.push(el);
  return [...found, document.scrollingElement ?? document.documentElement];
}

/** Returns a step for each frame: it scrolls the innermost holder that still can, for a pointer at height `y`. */
export function createEdgeScroll(root: HTMLElement): (y: number, dt: number) => boolean {
  const inside = holders(root);
  const page = inside.at(-1);
  const nudge = createNudge();
  return (y, dt) =>
    inside.some((el) => {
      // Its visible part: its own edge may be outside the window.
      const box = el === page ? { top: 0, bottom: window.innerHeight } : el.getBoundingClientRect();
      const by = edgeSpeed(y, Math.max(0, box.top), Math.min(window.innerHeight, box.bottom)) * dt;
      return nudge(el, "y", by);
    });
}
