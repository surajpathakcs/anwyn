// The small roll of a stepped number: the old one leaves as the new one arrives.
import { prefersReducedMotion } from "../internal/media";

/** `way` is 1 for more (everything moves up) and -1 for less. */
export function roll(input: HTMLElement, ghost: HTMLElement, before: string, way: 1 | -1): void {
  if (prefersReducedMotion()) return;
  ghost.textContent = before;
  const timing = { duration: 180, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" };
  for (const el of [input, ghost]) if ("getAnimations" in el) for (const a of el.getAnimations()) a.cancel();
  ghost.animate(
    [
      { translate: "0 0", opacity: 1 },
      { translate: `0 ${-0.4 * way}em`, opacity: 0 },
    ],
    timing,
  );
  input.animate(
    [
      { translate: `0 ${0.4 * way}em`, opacity: 0 },
      { translate: "0 0", opacity: 1 },
    ],
    timing,
  );
}
