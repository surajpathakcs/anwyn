// How far along the reader is, from positions in the page (all in px from the top of the document).
import { clamp } from "../internal/math";

/**
 * The heading being read, as an index into `tops`; -1 before the first. `line` is where the
 * reading line sits; at the very bottom of the page (`max`) it's the last one.
 */
export function headingAt(tops: readonly number[], line: number, y: number, max: number) {
  const n = tops.length;
  let k = -1;
  while (k + 1 < n && tops[k + 1] <= line + 1) k++;
  if (n && y >= max - 2) k = n - 1;
  return k;
}

/** How much of the article has gone by, 0 to 1: all of it once its `end` is in view. */
export function progressAt(y: number, end: number, vh: number, max: number) {
  const span = Math.min(end - vh, max);
  return span > 0 ? clamp(y / span) : 1;
}

/** The readout as `percent|time left`. */
export function readout(p: number, words: number, wordsPerMinute: number) {
  return `${Math.round(p * 100)}%|${p > 0.995 ? "done" : `${Math.max(1, Math.ceil(((1 - p) * words) / wordsPerMinute))} min left`}`;
}

/** Maps `line`, between a and b in the article, onto the stretch from `from` to `to` on the rail. */
export function between(line: number, a: number, b: number, from: number, to: number) {
  const t = b > a ? clamp((line - a) / (b - a)) : 1;
  return from + (to - from) * t;
}
