import { clamp, easeInOutSine, easeOutCubic } from "../internal/math";

/** Per channel [delay, span] as a fraction of the development time. Blue comes first, red last. */
export const CHANNELS = [
  [0.22, 0.68], // R
  [0.1, 0.6], // G
  [0, 0.55], // B
] as const;

/** How much of the real image is there in one channel at progress u (0 to 1). */
export const channelK = (u: number, delay: number, span: number): number => easeInOutSine(clamp((u - delay) / span));

/** The mid-tone exponent: 2.2 at the start (shadows first), falling to 1. */
export const filmGamma = (u: number): number => 1 + 1.2 * (1 - easeOutCubic(clamp(u)));

/**
 * Filter parameters at progress u for a latent colour (r, g, b in 0 to 1).
 * Writes [ampR, expR, offR, ampG, expG, offG, ampB, expB, offB] into `out`.
 * Each triple is an feComponentTransfer gamma function: amplitude * C^exponent + offset.
 */
export function filmParams(u: number, r: number, g: number, b: number, out: Float32Array): void {
  const gamma = filmGamma(u);
  let k = channelK(u, CHANNELS[0][0], CHANNELS[0][1]);
  out[0] = k;
  out[1] = gamma;
  out[2] = r * (1 - k);
  k = channelK(u, CHANNELS[1][0], CHANNELS[1][1]);
  out[3] = k;
  out[4] = gamma;
  out[5] = g * (1 - k);
  k = channelK(u, CHANNELS[2][0], CHANNELS[2][1]);
  out[6] = k;
  out[7] = gamma;
  out[8] = b * (1 - k);
}
