import { DEG, clamp, easeInOutCubic, easeOutBack, easeOutCubic } from "../internal/math";

export const TOP_SHARE = 0.88 / 2.88; // 0.305556
export const PANEL_SHARE = 1 / 2.88; // 0.347222
/** Where the folded packet's centre sits, as a fraction of the sheet's height. */
export const PACKET_CENTRE = TOP_SHARE + PANEL_SHARE / 2; // 0.479167

/** Degrees folded for each flap (180 folded, 0 flat) and how broken the seal is (0 whole, 1 cracked). */
export interface Fold {
  top: number;
  bottom: number;
  crack: number;
}

/**
 * Opening, `t` ms after it began, from the fold `from` (180/180/0 when sealed; anything when reversing).
 * Writes into `out`; returns true while still moving.
 *   crack 0-260ms, then the top flap from 180ms over 920ms (easing out), then the bottom flap from 78% of
 *   the top's run over 1000ms, easing out with a small settle past flat.
 * Durations shrink in proportion to how far each flap still has to go.
 */
export function opening(t: number, from: Fold, out: Fold): boolean {
  out.crack = Math.max(from.crack, clamp(t / 260));
  const delayT = from.crack < 1 ? 180 : 0;
  const durT = 920 * (from.top / 180);
  const kT = durT > 0 ? easeOutCubic(clamp((t - delayT) / durT)) : 1;
  out.top = from.top * (1 - kT);
  const delayB = delayT + 0.78 * durT;
  const durB = 1000 * (Math.max(0, from.bottom) / 180);
  const kB = durB > 0 ? easeOutBack(clamp((t - delayB) / durB), 0.5) : 1;
  out.bottom = from.bottom * (1 - kB);
  return t < Math.max(delayT + durT, delayB + durB, from.crack < 1 ? 260 : 0);
}

/**
 * Folding, `t` ms after it began, from `from`. Bottom flap first (900ms for a full fold), the top
 * flap starting at 78% of the bottom's run (900ms for a full fold), both easing in and out. The crack stays.
 */
export function folding(t: number, from: Fold, out: Fold): boolean {
  out.crack = from.crack;
  const durB = 900 * (1 - Math.max(0, from.bottom) / 180);
  const kB = durB > 0 ? easeInOutCubic(clamp(t / durB)) : 1;
  out.bottom = from.bottom + (180 - from.bottom) * kB;
  const delayT = 0.78 * durB;
  const durT = 900 * (1 - from.top / 180);
  const kT = durT > 0 ? easeInOutCubic(clamp((t - delayT) / durT)) : 1;
  out.top = from.top + (180 - from.top) * kT;
  return t < Math.max(durB, delayT + durT);
}

// Light from above and in front (screen y points down). |L| is about 1.
const LY = -0.55;
const LZ = 0.83;

/**
 * Light on one side of a flap relative to lying flat (1 = as lit as the flat page).
 * flap: 1 for the top flap (turns with rotateX(-a)), -1 for the bottom (rotateX(+a)). back: the outer side.
 */
export function lum(foldedDeg: number, flap: 1 | -1, back: boolean): number {
  const a = foldedDeg * DEG;
  const ny = flap * Math.sin(a);
  const nz = Math.cos(a);
  const d = ny * LY + nz * LZ;
  return (back ? -d : d) / LZ;
}

/** How dark (0..1 before scaling) a side with this light is. */
export const darkness = (l: number): number => clamp(1 - l);
/** How bright beyond flat (0..1 before scaling): reaches 1 when the side faces the light. */
export const brightness = (l: number): number => clamp((l - 1) / (1 / LZ - 1));

/** How strongly a flap standing at this angle shades the middle (0..1 before scaling). */
export const cast = (foldedDeg: number): number => Math.sin(clamp(foldedDeg, 0, 180) * DEG);

/**
 * Whether the letter should open (true), fold (false) or stay as it is (null), from the root's
 * top and height and the viewport height. `wantOpen` is the current target.
 */
export function trigger(top: number, height: number, vh: number, wantOpen: boolean, refold: boolean): boolean | null {
  const packet = top + height * PACKET_CENTRE;
  if (!wantOpen && (packet < 0.68 * vh || (top >= 0 && top + height <= vh))) return true;
  if (wantOpen && refold && top > 0.92 * vh) return false;
  return null;
}
