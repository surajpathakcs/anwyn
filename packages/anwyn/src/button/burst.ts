// Where the petals fly when something is liked. Pure, and the same every time, so the server draws what the browser does.

export interface Petal {
  /** Which way it flies, in degrees from straight up. */
  turn: number;
  /** How far, in em. */
  far: number;
  /** How large, in em. */
  size: number;
  /** How long it waits, in milliseconds. */
  wait: number;
}

const COUNT = 11;

/** Evenly round, then each a little out of place, or it would look like a machine's. */
export const petals: readonly Petal[] = Array.from({ length: COUNT }, (_, i) => {
  const stray = Math.sin(i * 12.9898) * 0.5;
  return {
    turn: Math.round((i + stray * 0.7) * (360 / COUNT)),
    far: Math.round((1.6 + (i % 2) * 0.5 + stray * 0.35) * 100) / 100,
    size: Math.round((0.25 + ((i * 7) % 3) * 0.06) * 100) / 100,
    wait: (i % 3) * 18,
  };
});
