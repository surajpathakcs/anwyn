// Moves cards and tiles about. No React.
import { prefersReducedMotion } from "../internal/media";

const FLIGHT = 460;
// Across at once, down late: together they make an arc.
const ACROSS = "cubic-bezier(0.2, 0.6, 0.35, 1)";
const DOWN = "cubic-bezier(0.6, 0, 0.3, 1)";
const HOUSE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

/** The elements in `host`, by the `data-key` they carry. */
export function byKey(host: HTMLElement): Map<string, HTMLElement> {
  const found = new Map<string, HTMLElement>();
  for (const el of host.children) if (el instanceof HTMLElement && el.dataset.key) found.set(el.dataset.key, el);
  return found;
}

/** Flies a card from the tile it stands for to where it lies in the pile. */
export function fly(tile: HTMLElement, card: HTMLElement, delay: number): void {
  const pile = card.parentElement;
  if (!pile || prefersReducedMotion()) return;
  const from = tile.getBoundingClientRect();
  const to = pile.getBoundingClientRect();
  if (!to.width) return;
  const scale = from.width / to.width;
  const x = from.left + from.width / 2 - to.left - to.width / 2;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  const radius = parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0;
  const timing: KeyframeAnimationOptions = { duration: FLIGHT, delay, fill: "backwards" };
  card.animate({ translate: [`${x}px 0px`, "0px 0px"] }, { ...timing, easing: ACROSS });
  // Added to the first, so each axis keeps its own pace.
  card.animate({ translate: [`0px ${y}px`, "0px 0px"] }, { ...timing, easing: DOWN, composite: "add" });
  card.animate(
    [
      {
        offset: 0,
        scale: String(scale),
        rotate: "0deg",
        opacity: 1,
        borderRadius: `${radius / scale}px`,
        boxShadow: "0 0 0 0 transparent",
      },
    ],
    { ...timing, easing: ACROSS },
  );
}

/** Leaves a copy of an element that is gone in `host`, to play its last movement there. */
export function leave(host: HTMLElement, gone: HTMLElement, last: Keyframe, place?: DOMRect): void {
  if (prefersReducedMotion()) return;
  const ghost = gone.cloneNode(true) as HTMLElement;
  if (place)
    ghost.style.cssText += `;position:absolute;left:${place.x}px;top:${place.y}px;width:${place.width}px;height:${place.height}px`;
  host.append(ghost);
  void ghost
    .animate([{ ...last, opacity: 0 }], { duration: 220, easing: "cubic-bezier(0.4, 0, 0.7, 0.6)", fill: "forwards" })
    .finished.finally(() => ghost.remove());
}

const layoutOf = (el: HTMLElement): DOMRect =>
  new DOMRect(el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight);

export type Places = ReadonlyMap<string, { el: HTMLElement; place: DOMRect }>;

/** Where each tile lies in the grid, whatever movement it is in the middle of. */
export const placesOf = (grid: HTMLElement): Places =>
  new Map(Array.from(byKey(grid), ([key, el]) => [key, { el, place: layoutOf(el) }]));

/** Glides tiles from their places in `before`, lets new ones appear, and lets the removed ones go. */
export function closeGaps(host: HTMLElement, before: Places, after: Places): void {
  if (prefersReducedMotion()) return;
  for (const [key, { el, place }] of after) {
    const was = before.get(key)?.place;
    if (!was) {
      el.animate({ opacity: [0, 1], scale: ["0.94", "1"] }, { duration: 360, easing: HOUSE });
      continue;
    }
    const x = was.x - place.x;
    const y = was.y - place.y;
    // Added to any glide still under way, so a change of course doesn't jump.
    if (x || y)
      el.animate({ translate: [`${x}px ${y}px`, "0px 0px"] }, { duration: 460, easing: HOUSE, composite: "add" });
  }
  for (const [key, { el, place }] of before) if (!after.has(key)) leave(host, el, { scale: "0.86" }, place);
}
