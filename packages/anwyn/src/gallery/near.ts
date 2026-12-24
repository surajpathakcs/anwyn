// Which photo an arrow key goes to: the neighbour in space. Pure.
import type { Box } from "../internal/box";

const cx = (box: Box): number => box.left + box.width / 2;
const cy = (box: Box): number => box.top + box.height / 2;
/** How much two stretches share. Negative is the space between them. */
const shared = (a: number, aSize: number, b: number, bSize: number): number =>
  Math.min(a + aSize, b + bSize) - Math.max(a, b);

/**
 * The index `key` moves to from `from`, or null if it isn't a moving key or there's nothing that way. Boxes are
 * measured from the start side, so `rtl` turns left and right round.
 */
export function near(boxes: readonly Box[], from: number, key: string, rtl = false): number | null {
  if (key === "Home") return boxes.length ? 0 : null;
  if (key === "End") return boxes.length ? boxes.length - 1 : null;
  const here = boxes.at(from);
  const sideways = key === "ArrowLeft" || key === "ArrowRight";
  if (!here || (!sideways && key !== "ArrowUp" && key !== "ArrowDown")) return null;
  const way = (key === "ArrowRight" || key === "ArrowDown" ? 1 : -1) * (sideways && rtl ? -1 : 1);

  let best: number | null = null;
  let least = [Infinity, Infinity];
  boxes.forEach((box, i) => {
    const ahead = (sideways ? cx(box) - cx(here) : cy(box) - cy(here)) * way;
    const beside = sideways
      ? shared(here.top, here.height, box.top, box.height)
      : shared(here.left, here.width, box.left, box.width);
    // Sideways stays level. Up and down prefer what's in line, and take what's there if nothing is.
    if (i === from || ahead <= 0.5 || (sideways && beside <= 0)) return;
    const gap = sideways
      ? -shared(here.left, here.width, box.left, box.width)
      : -shared(here.top, here.height, box.top, box.height);
    // A pixel or so is rounding, not a nearer photo.
    const score = [(beside > 1 ? 0 : 1e6) + Math.round(gap), -beside];
    if (score[0] < least[0] || (score[0] === least[0] && score[1] < least[1])) {
      best = i;
      least = score;
    }
  });
  return best;
}
