// The safe triangle: a pointer crossing other rows on its way to a submenu shouldn't close it. Pure.
import type { Box } from "./place";

export interface Point {
  x: number;
  y: number;
}

const side = (p: Point, a: Point, b: Point): number => (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);

/** Whether `now` lies between where the pointer was and the near edge of the submenu. */
export function aiming(was: Point, now: Point, sub: Box): boolean {
  const onRight = sub.left + sub.width / 2 > was.x;
  const x = onRight ? sub.left : sub.left + sub.width;
  // Only a move towards it counts. Straight up or down is someone choosing another row.
  if (onRight ? now.x <= was.x : now.x >= was.x) return false;
  const signs = [
    side(now, was, { x, y: sub.top - 4 }),
    side(now, { x, y: sub.top - 4 }, { x, y: sub.top + sub.height + 4 }),
    side(now, { x, y: sub.top + sub.height + 4 }, was),
  ];
  return signs.every((s) => s >= 0) || signs.every((s) => s <= 0);
}
