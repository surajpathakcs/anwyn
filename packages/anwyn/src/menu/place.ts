// Where a menu and its submenus go, and which corner they grow from. Pure.
import { clamp } from "../internal/math";

/** The least room to the edge of the window, in CSS pixels. */
export const SPARE = 8;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface Size {
  width: number;
  height: number;
}
export interface Place {
  left: number;
  top: number;
  x: "left" | "right";
  y: "top" | "bottom";
}

const within = (at: number, length: number, limit: number): number =>
  clamp(at, SPARE, Math.max(SPARE, limit - SPARE - length));

/** Below the anchor, lined up with one of its edges. A point is an anchor with no size. */
export function placeRoot(
  anchor: Box,
  size: Size,
  view: Size,
  { align, rtl, gap }: { align: "start" | "end"; rtl: boolean; gap: number },
): Place {
  const under = anchor.top + anchor.height + gap;
  const over = anchor.top - gap - size.height;
  const flipY = under + size.height > view.height - SPARE && anchor.top > view.height - anchor.top - anchor.height;
  const fromLeft = (align === "start") !== rtl;
  const lined = (left: boolean): number => (left ? anchor.left : anchor.left + anchor.width - size.width);
  const fits = (at: number): boolean => at >= SPARE && at + size.width <= view.width - SPARE;
  const left = !fits(lined(fromLeft)) && fits(lined(!fromLeft)) ? !fromLeft : fromLeft;
  return {
    left: within(lined(left), size.width, view.width),
    top: within(flipY ? over : under, size.height, view.height),
    x: left ? "left" : "right",
    y: flipY ? "bottom" : "top",
  };
}

/** Beside its row, towards the end of the line, with its first row level with that row. */
export function placeSub(
  row: Box,
  parent: Box,
  size: Size,
  view: Size,
  { rtl, inset }: { rtl: boolean; inset: number },
): Place {
  const right = parent.left + parent.width - 2;
  const left = parent.left - size.width + 2;
  const fitsRight = right + size.width <= view.width - SPARE;
  const fitsLeft = left >= SPARE;
  const toRight = rtl ? !fitsLeft && fitsRight : fitsRight || !fitsLeft;
  const down = row.top - inset;
  const flip = down + size.height > view.height - SPARE;
  return {
    left: within(toRight ? right : left, size.width, view.width),
    top: within(flip ? row.top + row.height + inset - size.height : down, size.height, view.height),
    x: toRight ? "left" : "right",
    y: flip ? "bottom" : "top",
  };
}
