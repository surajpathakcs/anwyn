/**
 * How far through lighting the text is (0..1), from its box and the viewport.
 * 0 when its top is at `start` of the viewport; 1 when its bottom reaches `end`.
 */
export function progress(top: number, height: number, vh: number, start: number, end: number): number {
  const p = (start * vh - top) / ((start - end) * vh + height);
  return p < 0 ? 0 : p > 1 ? 1 : p;
}
