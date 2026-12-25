import { smallMap } from "./photo";
import { paintPlain, toPicture } from "./plain";
import type { Axes, Vec } from "./sphere";

/** The world is this share of its box across; the rest is for its air and the routes over its edge. */
export const ACROSS = 1 / 1.12;
const SIZE = 64;

/** The address of a small picture of the world, soft as one out of focus: what the server sends. */
export function stillPicture(view: Axes, sun: Vec | null): string {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  paintPlain(pixels, SIZE, (SIZE / 2) * ACROSS, view, sun, smallMap());
  return toPicture(pixels, SIZE);
}
