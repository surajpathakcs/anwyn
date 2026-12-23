export interface Ink {
  /** How much of the line is inked, 0 to 1. */
  share: number;
  /** The last entry whose mark the ink has reached; -1 before the first. */
  index: number;
}

/**
 * Where the page is being read: 60% down the window. When less than the rest of the window is left to scroll, the point
 * goes down to meet the bottom, so the line can still finish.
 */
export const readingPoint = (height: number, left: number): number => Math.max(height * 0.6, height - left);

/** `tops`, `heights` and `point` are measured from the same place. `mark` is how far down an entry its mark sits. */
export function ink(tops: readonly number[], heights: readonly number[], mark: number, point: number): Ink {
  const last = tops.length - 1;
  if (last < 0) return { share: 0, index: -1 };
  const from = tops[0] + mark;
  const to = tops[last] + heights[last];
  const share = point >= to ? 1 : point <= from ? 0 : (point - from) / (to - from);
  return { share, index: share === 1 ? last : tops.findLastIndex((top) => top + mark <= point) };
}

/** The group whose year is beside you: the last to have come up to `line`, or else the first. */
export const groupAt = (tops: readonly number[], line: number): number =>
  Math.max(
    0,
    tops.findLastIndex((top) => top <= line),
  );
