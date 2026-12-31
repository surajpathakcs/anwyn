// The curve between two steps. Pure.
import type { Point, Size } from "./layout";

export interface Box extends Point, Size {}

export const startOf = ({ x, y, width, height }: Box, isRight: boolean): Point =>
  isRight ? { x: x + width, y: y + height / 2 } : { x: x + width / 2, y: y + height };
export const endOf = ({ x, y, width, height }: Box, isRight: boolean): Point =>
  isRight ? { x, y: y + height / 2 } : { x: x + width / 2, y };

const f = (n: number): string => String(Math.round(n * 10) / 10);

/** Leaves and arrives along the flow. One that goes back swings out, so it's never lost behind its steps. */
export function curve(a: Point, b: Point, isRight: boolean): { d: string; middle: Point } {
  const ahead = isRight ? b.x - a.x : b.y - a.y;
  const aside = isRight ? b.y - a.y : b.x - a.x;
  const reach = ahead > 0 ? Math.max(ahead / 2, Math.min(24, ahead)) : Math.min(180, 60 - ahead / 3);
  const swing = ahead < 0 && Math.abs(aside) < 60 ? 110 : 0;
  const c1 = isRight ? { x: a.x + reach, y: a.y + swing } : { x: a.x + swing, y: a.y + reach };
  const c2 = isRight ? { x: b.x - reach, y: b.y + swing } : { x: b.x + swing, y: b.y - reach };
  const at = (p: "x" | "y"): number => (a[p] + 3 * c1[p] + 3 * c2[p] + b[p]) / 8;
  return {
    d: `M${f(a.x)},${f(a.y)}C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(b.x)},${f(b.y)}`,
    middle: { x: at("x"), y: at("y") },
  };
}

/** Around all of them, or null when there are none. */
export function around(boxes: readonly Box[]): Box | null {
  if (!boxes.length) return null;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y, width, height } of boxes) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + width);
    bottom = Math.max(bottom, y + height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export interface Sight extends Point {
  scale: number;
}
export const LEAST = 0.2;
export const MOST = 2;

/** Smaller than this, the words can't be read. */
export const READABLE = 0.7;

/**
 * All of it in the window with a margin, but never larger than life. With a `least` it may not fit: then it shows where
 * the flow starts.
 */
export function fit(all: Box, stage: Size, isRight: boolean, least = LEAST, margin = 28): Sight {
  const scale = Math.max(
    least,
    Math.min(
      1,
      (stage.width - 2 * margin) / Math.max(1, all.width),
      (stage.height - 2 * margin) / Math.max(1, all.height),
    ),
  );
  const place = (from: number, size: number, room: number, isAlong: boolean): number => {
    const isOver = isAlong && size * scale > room - 2 * margin + 1;
    return (isOver ? margin : (room - size * scale) / 2) - from * scale;
  };
  return {
    scale,
    x: place(all.x, all.width, stage.width, isRight),
    y: place(all.y, all.height, stage.height, !isRight),
  };
}

/** Zooms with what's under `at` staying where it is. */
export function zoom(sight: Sight, at: Point, by: number): Sight {
  const scale = Math.min(MOST, Math.max(LEAST, sight.scale * by));
  const real = scale / sight.scale;
  return { scale, x: at.x - (at.x - sight.x) * real, y: at.y - (at.y - sight.y) * real };
}

/** Moved just enough for the box to be seen whole. */
export function reveal(sight: Sight, box: Box, stage: Size, margin = 16): Sight {
  const need = (from: number, size: number, room: number): number => {
    if (from < margin) return margin - from;
    const over = from + size - (room - margin);
    return over > 0 ? -Math.min(over, from - margin) : 0;
  };
  return {
    scale: sight.scale,
    x: sight.x + need(sight.x + box.x * sight.scale, box.width * sight.scale, stage.width),
    y: sight.y + need(sight.y + box.y * sight.scale, box.height * sight.scale, stage.height),
  };
}
