// Where each photo goes on a wall of a given width, in whole pixels. Pure.
import type { Box } from "../internal/box";

export interface Packing {
  /** The row height or column width aimed at. */
  size: number;
  gap: number;
  /** Extra room under each picture, for a caption. */
  below?: number;
}
export interface Packed {
  boxes: Box[];
  height: number;
}

/** A last row may grow this much past `size` to reach the edge, and no more. */
const STRETCH = 1.25;

const total = (ratios: readonly number[]): number => ratios.reduce((sum, ratio) => sum + ratio, 0);

/** Justified rows: every full row is exactly as wide as the wall. */
export function rows(ratios: readonly number[], width: number, { size, gap, below = 0 }: Packing): Packed {
  const boxes: Box[] = [];
  const high = (row: readonly number[]): number => (width - gap * (row.length - 1)) / total(row);
  let top = 0;
  let row: number[] = [];

  const set = (last: boolean): void => {
    const room = width - gap * (row.length - 1);
    const natural = high(row);
    const height = last ? Math.min(natural, size * STRETCH) : natural;
    // Edges are rounded from the start of the row, so the rounding never adds up.
    const full = height === natural ? room : height * total(row);
    const sum = total(row);
    let done = 0;
    let edge = 0;
    row.forEach((ratio, i) => {
      done += ratio;
      const next = Math.round((full * done) / sum);
      boxes.push({ left: edge + gap * i, top, width: next - edge, height: Math.round(height) + below });
      edge = next;
    });
    top += Math.round(height) + below + gap;
    row = [];
  };

  for (const ratio of ratios) {
    row.push(ratio);
    const now = high(row);
    if (now > size) continue;
    // Full: take this one too, or leave it for the next row, whichever comes closer to `size`.
    if (row.length > 1 && (now <= 0 || high(row.slice(0, -1)) - size < size - now)) {
      row.pop();
      set(false);
      row.push(ratio);
      if (high(row) <= size) set(false);
    } else set(false);
  }
  if (row.length) set(true);
  return { boxes, height: Math.max(0, top - gap) };
}

/** Columns of one width: each photo goes to the shortest, the first of equals, so the order stays readable. */
export function columns(ratios: readonly number[], width: number, { size, gap, below = 0 }: Packing): Packed {
  const count = Math.max(1, Math.round((width + gap) / (size + gap)));
  const edge = (i: number): number => Math.round((i * (width + gap)) / count);
  const tops = Array.from({ length: count }, () => 0);
  const boxes = ratios.map((ratio): Box => {
    const at = tops.indexOf(Math.min(...tops));
    const wide = edge(at + 1) - edge(at) - gap;
    const box = { left: edge(at), top: tops[at], width: wide, height: Math.round(wide / ratio) + below };
    tops[at] += box.height + gap;
    return box;
  });
  return { boxes, height: Math.max(0, Math.max(...tops) - gap) };
}
