// A critically damped spring that brings offsets to nothing. Pure: no DOM.

/** Settles in about 450 ms. */
const OMEGA = 15;

/**
 * Moves every offset towards zero for `dt` seconds, keeping its speed, so it can be interrupted.
 * The exact solution, so it's steady through slow frames. False once everything rests.
 */
export function settle(offset: Float64Array, speed: Float64Array, dt: number): boolean {
  const decay = Math.exp(-OMEGA * dt);
  let moving = false;
  for (let i = 0; i < offset.length; i++) {
    const x = offset[i];
    const push = speed[i] + OMEGA * x;
    offset[i] = (x + push * dt) * decay;
    speed[i] = (speed[i] - OMEGA * push * dt) * decay;
    if (Math.abs(offset[i]) > 0.3 || Math.abs(speed[i]) > 4) moving = true;
    else offset[i] = speed[i] = 0;
  }
  return moving;
}
