// How far a row of faces can spread and stay in the window. Pure.

export interface Spread {
  /** How much further each face goes than the one before it, in pixels. */
  step: number;
  /** How far the whole row goes back towards its start, in pixels. */
  back: number;
}

/**
 * `gaps` is one less than the faces, `step` what each would like, `before` and `after` the room on the row's two sides:
 * less than nothing where the row itself is over the edge. It spreads towards its end; what doesn't fit there goes the
 * other way, and only then are the steps smaller.
 */
export function spreadIn(gaps: number, step: number, before: number, after: number): Spread {
  if (gaps < 1) return { step, back: 0 };
  const left = Math.max(0, before);
  const wide = Math.max(0, Math.min(gaps * step, left + after));
  return { step: wide / gaps, back: Math.min(left, Math.max(0, wide - after)) };
}
