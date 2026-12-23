// The shape of the swell, its spring, and which icon a key goes to. Pure: no DOM.

/** How much of the full swell an icon gets, `distance` px from the pointer: a raised cosine, 1 down to 0. */
export function bump(distance: number, reach: number): number {
  const d = Math.abs(distance);
  return d >= reach ? 0 : (1 + Math.cos((Math.PI * d) / reach)) / 2;
}

/**
 * How much the row has grown before the point `x`, when the slot round each resting centre has grown by `extra`.
 * Moving everything by grown(centre) - grown(pointer) keeps the point under the pointer where it is.
 */
export function grown(x: number, centres: ArrayLike<number>, extra: ArrayLike<number>, pitch: number): number {
  let sum = 0;
  for (let i = 0; i < centres.length; i++) {
    sum += extra[i] * Math.min(1, Math.max(0, (x - centres[i]) / pitch + 0.5));
  }
  return sum;
}

/** The index of the centre nearest to `x`, or -1 if there are none. */
export function nearest(x: number, centres: ArrayLike<number>): number {
  let best = -1;
  for (let i = 0; i < centres.length; i++) {
    if (best < 0 || Math.abs(centres[i] - x) < Math.abs(centres[best] - x)) best = i;
  }
  return best;
}

export interface Amount {
  value: number;
  speed: number;
}

/** Springs the amount toward `to` for `dt` seconds. Returns false once it has settled there. */
export function ease(amount: Amount, to: number, dt: number): boolean {
  // Two short steps are steadier than one long one when frames are slow.
  const h = dt / 2;
  for (let i = 0; i < 2; i++) {
    amount.speed += (380 * (to - amount.value) - 36 * amount.speed) * h;
    amount.value += amount.speed * h;
  }
  if (Math.abs(to - amount.value) > 0.002 || Math.abs(amount.speed) > 0.02) return true;
  amount.value = to;
  amount.speed = 0;
  return false;
}

/** The index `key` moves to from `at`, round the ends, or null if it isn't a moving key. */
export function moveTo(key: string, at: number, count: number, upright: boolean, rtl: boolean): number | null {
  const step = rtl && !upright ? -1 : 1;
  if (key === (upright ? "ArrowDown" : "ArrowRight")) return (at + step + count) % count;
  if (key === (upright ? "ArrowUp" : "ArrowLeft")) return (at - step + count) % count;
  if (key === "Home") return 0;
  return key === "End" ? count - 1 : null;
}
