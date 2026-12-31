// The strip of pictures: where each one lies, and how the sides curl. Pure: no DOM.
// Lengths are CSS px. A place on the strip is counted from the middle of the first picture.
import { clamp } from "../internal/math";

/** A picture's width divided by its height, unless it says otherwise. */
export const RATIO = 0.8;

/** Width over height, kept to what can be shown. */
export const ratioOf = (ratio: number | undefined): number =>
  ratio !== undefined && Number.isFinite(ratio) && ratio > 0 ? clamp(ratio, 0.25, 4) : RATIO;

export interface Strip {
  /** The middle of each picture. */
  middles: number[];
  widths: number[];
  /** Once round, back to the first picture. */
  round: number;
}

export function layStrip(ratios: readonly number[], height: number, gap: number): Strip {
  const widths = ratios.map((ratio) => ratio * height);
  const middles: number[] = [];
  let edge = widths.length > 0 ? -widths[0] / 2 : 0;
  for (const width of widths) {
    middles.push(edge + width / 2);
    edge += width + gap;
  }
  return { middles, widths, round: edge + (widths[0] ?? 0) / 2 };
}

/** The same place on a loop, as near to 0 as it can be. */
export const wrap = (at: number, round: number): number => at - round * Math.round(at / round);

/** The remainder, never negative. */
export const mod = (n: number, by: number): number => ((n % by) + by) % by;

/** Where stop `n` lies. Stops go on for ever both ways: after the last picture comes the first. */
export const placeOf = ({ middles, round }: Strip, n: number): number =>
  middles[mod(n, middles.length)] + Math.floor(n / middles.length) * round;

/** The stop nearest to a place. */
export function nearestStop({ middles, round }: Strip, at: number): number {
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < middles.length; i++) {
    const turns = Math.round((at - middles[i]) / round);
    const away = Math.abs(at - middles[i] - turns * round);
    if (away < least) {
      least = away;
      best = i + turns * middles.length;
    }
  }
  return best;
}

/** The stop showing picture `index` of `count` that is nearest to stop `from`. */
export const stopFor = (index: number, count: number, from: number): number =>
  index + count * Math.round((from - index) / count);

/** How often the pictures must be repeated so that no one sees where the loop closes. */
export function copiesFor(strip: Strip, width: number): number {
  if (strip.widths.length < 2) return 1;
  const seen = width * 1.2 + Math.max(...strip.widths);
  return clamp(Math.ceil(seen / strip.round), 1, 12);
}

/** How far the strip has turned at the very edge, in radians. A quarter turn (1.57) would be edge-on. */
export const TURN = 1.3;
/** How much taller the strip gets for coming nearer, at a quarter turn. */
export const RISE = 0.2;

export interface Curl {
  /** Up to here from the middle it is flat. */
  flat: number;
  /** The radius of the bend. */
  radius: number;
  /** How strongly it is bent. 0 is flat. */
  amount: number;
}

/** The bend of a strip `height` tall seen in a window `width` wide. */
export function curlOf(width: number, height: number, amount: number): Curl {
  const reach = Math.min(width * 0.2, height * 0.55);
  return { flat: width / 2 - reach, radius: reach / Math.sin(TURN), amount };
}

/**
 * Where a place on the strip is seen, both from the middle of the window. The sides lie on the inside of a cylinder
 * that comes towards you, so they are squeezed as they turn away. The vertex shader has the same rule.
 */
export function seenAt(at: number, { flat, radius, amount }: Curl): number {
  const turn = (Math.abs(at) - flat) / radius;
  if (turn <= 0) return at;
  const bent = flat + radius * (turn < TURN ? Math.sin(turn) : Math.sin(TURN) + (turn - TURN) * Math.cos(TURN));
  return Math.sign(at) * (Math.abs(at) + (bent - Math.abs(at)) * Math.min(1, amount));
}
