// Grows a sheet out of a card and back into it. No React.
import { prefersReducedMotion } from "../internal/media";

/** Gathers speed, so the way is seen, and lands softly. */
const EASE = "cubic-bezier(0.4, 0, 0.1, 1)";
type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;

const frame = (box: Box, radius: string): Keyframe => ({
  left: `${box.left}px`,
  top: `${box.top}px`,
  width: `${box.width}px`,
  height: `${box.height}px`,
  borderRadius: radius,
});

/** How much of `whole`'s height `part` takes. */
const share = (part: HTMLElement, whole: HTMLElement): string =>
  `${((part.offsetHeight / whole.offsetHeight) * 100).toFixed(2)}%`;

/**
 * Moves `sheet` from where it is now (or from `card`, when it has only just appeared) to `card` or to its own place.
 * Called again halfway, it turns round from there. Resolves true if it got to the end.
 */
export async function grow(sheet: HTMLElement, card: HTMLElement, to: "open" | "closed"): Promise<boolean> {
  const running = sheet.getAnimations().find((animation) => animation.id === "anwyn-bento");
  const now = running ? sheet.getBoundingClientRect() : null;
  const nowRadius = running ? getComputedStyle(sheet).borderRadius : null;
  const picture = sheet.querySelector<HTMLElement>(".anwyn-bento-picture");
  const pictureNow = running && picture ? share(picture, sheet) : null;
  for (const animation of picture?.getAnimations() ?? []) if (animation.id === "anwyn-bento") animation.cancel();
  running?.cancel();
  if (prefersReducedMotion()) return true;

  const home = sheet.getBoundingClientRect();
  const homeRadius = getComputedStyle(sheet).borderRadius;
  const closed = frame(card.getBoundingClientRect(), getComputedStyle(card).borderRadius);
  const open = frame(home, homeRadius);
  const from = now && nowRadius ? frame(now, nowRadius) : to === "open" ? closed : open;
  const timing: KeyframeAnimationOptions = {
    id: "anwyn-bento",
    duration: to === "open" ? 620 : 460,
    easing: EASE,
    fill: to === "closed" ? "forwards" : "none",
  };
  // The picture keeps the share of the height it has in the card, and gives up some as the words arrive.
  const inCard = card.querySelector<HTMLElement>(".anwyn-bento-picture");
  if (picture && inCard) {
    const shares = { closed: share(inCard, card), open: share(picture, sheet) };
    const start = pictureNow ?? shares[to === "open" ? "closed" : "open"];
    const heights = [start, shares[to]];
    picture.animate({ height: heights, minHeight: heights }, timing);
  }
  const animation = sheet.animate([from, to === "open" ? open : closed], timing);
  return animation.finished.then(
    () => true,
    () => false, // cancelled: it was turned round
  );
}
