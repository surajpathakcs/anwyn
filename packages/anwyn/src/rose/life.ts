import { clamp, easeInOutCubic, lerp } from "../internal/math";
import { PETALS } from "./petals";
import type { Pose } from "./scene";
import { NOD, SLUMP } from "./stem";

const BLOOM = 4.8; // seconds from bud to full rose
const WITHER = 3.2; // seconds from a click until the last petal has gone
const REGROW = 1.4; // seconds for a new bud to rise and the leaves to recover

/** How it stands before its first frame: a closed bud. */
export const BUD: Readonly<Pose> = { open: 0.26, size: 0.6, nod: NOD, dim: 1, spin: 0.4, curl: 0, wilt: 0, brown: 0 };

/**
 * One rose's life on its own clock. `gone` marks the petals that have fallen and `fallAt` when
 * each lets go (-1: not at all); both are reset when the new bud rises.
 */
export function createLife(gone: Uint8Array, fallAt: Float32Array, still: boolean) {
  // Its life: it blooms from `bloomAt`; a click withers it from `witherAt`, then a new bud
  // rises and blooms. `from` is how open it was when it began to wither.
  let bloomAt = 0.9;
  let witherAt = -1;
  let from = { open: 1, size: 0.88 };

  const pose = (T: number): Pose => {
    const spin = still ? 0.4 : 0.4 + T * 0.16;
    if (witherAt >= 0 && T - witherAt >= WITHER + REGROW) {
      bloomAt = witherAt + WITHER + REGROW;
      witherAt = -1;
    }
    if (witherAt >= 0) {
      const u = T - witherAt;
      if (u < WITHER) {
        // It dries a little ahead of drooping: the browning runs in from the edges first.
        const w = easeInOutCubic(u / WITHER);
        return {
          open: from.open * (1 + 0.35 * w),
          size: from.size * (1 - 0.2 * w),
          nod: NOD + SLUMP * w,
          dim: 1 - 0.3 * w,
          spin,
          curl: w,
          wilt: w,
          brown: easeInOutCubic(clamp(u / (WITHER * 0.7))),
        };
      }
      // The petals are all gone: a new bud rises from the bare stem as the leaves recover.
      if (gone.some(Boolean)) {
        gone.fill(0);
        fallAt.fill(-1);
      }
      const v = easeInOutCubic((u - WITHER) / REGROW);
      return {
        open: 0.26,
        size: lerp(0.12, 0.6, v),
        nod: NOD + SLUMP * (1 - v),
        dim: 1,
        spin,
        curl: 0,
        wilt: 1 - v,
        brown: 0,
      };
    }
    const b = easeInOutCubic(clamp((T - bloomAt) / BLOOM));
    const breath = still ? 0 : 0.03 * (0.5 - 0.5 * Math.cos(T * 0.7)) * b;
    return {
      open: (0.26 + 0.74 * b) * (1 - breath),
      size: 0.6 + 0.28 * Math.sqrt(b),
      nod: NOD,
      dim: 1,
      spin,
      curl: 0,
      wilt: 0,
      brown: 0,
    };
  };

  const wither = (T: number) => {
    if (witherAt >= 0) return;
    const now = pose(T);
    from = { open: now.open, size: now.size };
    witherAt = T;
    // Once it has begun to dry, the petals let go: outer ones first, the heart last, unevenly.
    for (let p = 0; p < PETALS; p++) fallAt[p] = T + 0.45 + (p / (PETALS - 1)) * 2.1 + Math.random() * 0.5;
  };

  return { pose, wither };
}
