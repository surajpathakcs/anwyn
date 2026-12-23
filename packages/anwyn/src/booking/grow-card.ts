// The card starts as the box of the pressed time, then uncovers itself on the way to its place.
import { prefersReducedMotion } from "../internal/media";

export function growCard(card: HTMLElement, start: DOMRect): void {
  if (!("animate" in card) || prefersReducedMotion()) return;
  const end = card.getBoundingClientRect();
  const right = Math.max(0, end.width - start.width);
  const bottom = Math.max(0, end.height - start.height);
  card.animate(
    [
      {
        translate: `${start.left - end.left}px ${start.top - end.top}px`,
        clipPath: `inset(0 ${right}px ${bottom}px 0 round 0.75em)`,
      },
      { translate: "0px 0px", clipPath: "inset(0 0 0 0 round 1em)" },
    ],
    { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
  );
}
