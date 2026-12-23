// When the button shows its work, in milliseconds. Pure: no React, no DOM.

/** Work shorter than this never shows the ring, so quick work doesn't flicker. */
export const SHOW_AFTER = 150;
/** Once the ring shows, it stays at least this long, so it can be seen for what it is. */
export const MIN_BUSY = 400;
/** How long the result stays before the words come back. A failure is given longer to be noticed. */
export const HOLD = { done: 1100, failed: 2400 } as const;

/** How much longer the ring has to stay, if it showed at `shownAt` (null: it never did). */
export function ringLeft(shownAt: number | null, now: number): number {
  return shownAt === null ? 0 : Math.max(0, MIN_BUSY - (now - shownAt));
}
