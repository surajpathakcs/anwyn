// Where the menu of folded crumbs goes. Pure.
import { clamp } from "../internal/math";

/** The least room to the edge of the window, and the gap under the dots (px). */
const SPARE = 8;
const GAP = 6;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Under the dots, from their starting edge, or over them where there's more room. Always inside the window. */
export function place(
  dots: Box,
  size: { width: number; height: number },
  view: { width: number; height: number },
  rtl: boolean,
): { left: number; top: number; up: boolean } {
  const under = dots.bottom + GAP;
  const up = under + size.height > view.height - SPARE && dots.top > view.height - dots.bottom;
  const keep = (at: number, length: number, limit: number): number =>
    clamp(at, SPARE, Math.max(SPARE, limit - SPARE - length));
  return {
    left: keep(rtl ? dots.right - size.width : dots.left, size.width, view.width),
    top: keep(up ? dots.top - GAP - size.height : under, size.height, view.height),
    up,
  };
}
