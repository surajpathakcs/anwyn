// Which line each word is on, and when each piece starts.
import type { HeadlineBy, HeadlineEffect } from "./types";

export interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * The line of each box, in reading order. A box starts a new line when its middle is below everything on the line so
 * far, so larger or smaller words on one line stay together, even at a line height under 1.
 */
export function lineIndex(boxes: readonly Box[]): number[] {
  let line = 0;
  let bottom = Number.NEGATIVE_INFINITY;
  return boxes.map((box, i) => {
    if ((box.top + box.bottom) / 2 > bottom) {
      if (i > 0) line += 1;
      bottom = box.bottom;
    } else bottom = Math.max(bottom, box.bottom);
    return line;
  });
}

/** Where each line starts: its left edge, or its right one when reading right to left. */
export function lineStarts(boxes: readonly Box[], lines: readonly number[], rtl: boolean): number[] {
  const starts: number[] = [];
  boxes.forEach((box, i) => {
    const edge = rtl ? box.right : box.left;
    const line = lines[i];
    starts[line] = line in starts ? (rtl ? Math.max : Math.min)(starts[line], edge) : edge;
  });
  return starts;
}

export const STAGGER: Record<HeadlineBy, number> = { line: 0.09, word: 0.04, letter: 0.018 };

/** How long the ink takes to cross a line that arrives as one, in seconds. */
const WIPE = 0.4;

/**
 * Each piece's wait in seconds. `lines` is the line of every piece. By line, a line's pieces go together; ink also
 * crosses the line from its start.
 */
export function waits(
  lines: readonly number[],
  by: HeadlineBy,
  effect: HeadlineEffect,
  delay: number,
  stagger: number,
): number[] {
  if (by !== "line") return lines.map((_, i) => delay + i * stagger);
  const total = new Map<number, number>();
  for (const line of lines) total.set(line, (total.get(line) ?? 0) + 1);
  let at = 0;
  return lines.map((line, i) => {
    at = i > 0 && lines[i - 1] === line ? at + 1 : 0;
    const wipe = effect === "ink" ? (at / (total.get(line) ?? 1)) * WIPE : 0;
    return delay + line * stagger + wipe;
  });
}
