// Which rows have a picture, its shape, and where it lies in the strip. Pure.
import type { PeekItem } from "./types";

export interface Slide {
  item: PeekItem;
  /** Height over width. */
  shape: number;
  /** The shapes of all the slides above it, added up. */
  before: number;
}

/** Very tall and very wide pictures are cropped to these, so that the frame always suits a window. */
const TALLEST = 1.5;
const WIDEST = 0.4;

export function shapeOf(item: PeekItem): number {
  const { width = 4, height = 3 } = item.image ?? {};
  const shape = width > 0 && height > 0 ? height / width : 0.75;
  return Math.max(WIDEST, Math.min(TALLEST, shape));
}

/** A picture that failed to load counts as none. */
export const hasPicture = (item: PeekItem, failed: ReadonlySet<string>): boolean =>
  item.image ? !failed.has(item.image.src) : item.media !== undefined && item.media !== null && item.media !== false;

export function slidesOf(items: readonly PeekItem[], failed: ReadonlySet<string>): Slide[] {
  let before = 0;
  return items
    .filter((item) => hasPicture(item, failed))
    .map((item) => {
      const slide = { item, shape: shapeOf(item), before };
      before += slide.shape;
      return slide;
    });
}
