// Where each message lies. Pure: no DOM.

/** How much of each message behind the first shows over it, and the gap once they're spread out (px). */
const PEEK = 10;
const GAP = 10;
/** How many show while they're stacked. */
const SHOWN = 3;

export interface Lie {
  /** How far from the edge of the window, in px. */
  away: number;
  scale: number;
  /** Stacked messages are all as tall as the first, so only their edges show. */
  height: number;
  seen: boolean;
}

/** Lays out messages of these heights, first to last, in a stack or spread out. */
export function arrange(heights: readonly number[], spread: boolean): Lie[] {
  let away = 0;
  return heights.map((height, i) => {
    if (!spread) return { away: i * PEEK, scale: 1 - Math.min(i, SHOWN) * 0.05, height: heights[0], seen: i < SHOWN };
    const lie = { away, scale: 1, height, seen: true };
    away += height + GAP;
    return lie;
  });
}
