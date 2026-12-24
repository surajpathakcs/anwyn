// Which ratings can be given, and which one a finger is on. Pure.
import { clamp } from "../internal/math";

/** Whole stars, 1 to 100. */
export const starsIn = (max: number): number => (Number.isFinite(max) ? clamp(Math.round(max), 1, 100) : 5);

/** What may be given: whole stars or halves. Nothing, 0 and what isn't a number are no rating. */
export function toStep(value: number | null | undefined, max: number, half: boolean): number | null {
  if (!value || !Number.isFinite(value) || value < 0) return null;
  const size = half ? 0.5 : 1;
  return clamp(Math.round(value / size) * size, size, max);
}

/** What may be shown: any part of a star. */
export const toShown = (value: number | null | undefined, max: number): number | null =>
  value !== null && value !== undefined && Number.isFinite(value) ? clamp(value, 0, max) : null;

/** The word for a rating. Half a star more is already the next one's. */
export const wordFor = (words: readonly string[] | undefined, value: number | null): number =>
  words && value ? Math.min(words.length, Math.ceil(value)) - 1 : -1;

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const outside = (at: number, from: number, to: number): number => Math.max(from - at, 0, at - to);

/** The box a finger is on, or the nearest: first the row it's level with, then along it. */
export function nearest(boxes: readonly Box[], x: number, y: number): number {
  let best = -1;
  let least = [Infinity, Infinity];
  boxes.forEach((box, i) => {
    const far = [outside(y, box.top, box.bottom), outside(x, box.left, box.right)];
    if (far[0] > least[0] || (far[0] === least[0] && far[1] >= least[1])) return;
    best = i;
    least = far;
  });
  return best;
}
