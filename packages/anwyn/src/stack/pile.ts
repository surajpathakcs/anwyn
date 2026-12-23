// The arithmetic of a pile of cards. Pure.

/** How many later cards push one back. Past that it stays where it is: the floor. */
export const DEPTH = 3;
/** How many cards stop a step lower than the one before. The rest stop where the last of these does. */
export const LIFTS = 5;

export const lift = (index: number): number => Math.min(index, LIFTS);

/**
 * The room each card needs under it, so they all let go of the window at the same moment: what its lower edge is short
 * of the lowest one. `stick` is where each stops, `height` how tall it is.
 */
export function tails(stick: readonly number[], height: readonly number[]): number[] {
  const lowest = Math.max(...stick.map((at, i) => at + height[i]));
  return stick.map((at, i) => lowest - at - height[i]);
}

/** How far a card has come over the one before it, 0 to 1: its top going from `from` to `at`. */
export function covering(top: number, from: number, at: number): number {
  if (from <= at) return top <= at ? 1 : 0;
  return Math.min(1, Math.max(0, (from - top) / (from - at)));
}

/** How many cards deep card `index` is, in parts, given how far each card has come. */
export function depthOf(progress: readonly number[], index: number): number {
  let sum = 0;
  for (let j = index + 1; j <= index + DEPTH && j < progress.length; j++) sum += progress[j];
  return sum;
}
