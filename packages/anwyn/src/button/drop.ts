// Lets a drop go from the end of a button while it's pointed at, and takes it back. No React.
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { outline } from "./neck";
import { atRest, pull } from "./spring";

/** The space left between them, as a share of the height. */
const GAP = 0.11;

/** How far apart they can be before the neck breaks, for a speed: both in heights. A quick pull draws it out longer. */
const snapAt = (speed: number): number => 1.07 + clamp((speed - 1.6) * 0.09, 0, 0.36);

/** `path` is drawn over the button's own face while they're apart. Returns the cleanup. */
export function createDrop(el: HTMLElement, path: SVGPathElement): () => void {
  const events = new window.AbortController();
  const spring = atRest();
  let target = 0;

  const loop = createLoop({
    target: el,
    step(dt) {
      const { offsetWidth: width, offsetHeight: height } = el;
      const moving = pull(spring, target * height * (1 + GAP), 0, dt);
      path.setAttribute("d", outline(width, height, spring.x, height * snapAt(Math.abs(spring.vx) / height)));
      el.toggleAttribute("data-anwyn-flowing", moving || target > 0);
      return moving;
    },
  });
  const look = (): void => {
    const next = el.matches(":hover, :focus-visible") ? 1 : 0;
    if (next === target) return;
    target = next;
    loop.wake();
  };
  for (const type of ["pointerenter", "pointerleave", "pointercancel", "focus", "blur"])
    el.addEventListener(type, look, { signal: events.signal });
  return () => {
    events.abort();
    loop.dispose();
    el.removeAttribute("data-anwyn-flowing");
  };
}
