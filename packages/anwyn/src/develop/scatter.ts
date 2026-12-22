import { hash32, mulberry32 } from "../internal/math";

/** One photo's small offset and tilt on the table. */
export interface Jitter {
  /** Offsets in % of the photo's own width/height. */
  jx: number;
  jy: number;
  /** Tilt in degrees. */
  rot: number;
}

const round2 = (x: number): number => Math.round(x * 100) / 100;

/**
 * Seeded strew for one photo. A pure function of `seed` and the photo's identity, so the server and the
 * browser agree and adding a photo never moves the others.
 */
export function scatter(seed: number, key: string): Jitter {
  const rand = mulberry32(hash32(`${seed}:${key}`));
  const jx = (rand() * 2 - 1) * 8;
  const jy = (rand() * 2 - 1) * 6;
  const sign = rand() < 0.5 ? -1 : 1;
  const rot = sign * (1.2 + rand() * 5.3); // 1.2 to 6.5 degrees, never square to the table
  return { jx: round2(jx), jy: round2(jy), rot: round2(rot) };
}
