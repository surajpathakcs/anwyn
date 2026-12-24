// The sums of going sideways: no DOM. Distances are in pixels, counted from the start side.
import { clamp } from "../internal/math";

/** How far a drifting picture goes each way, as a share of its width. */
export const DRIFT = 0.04;

/** The page's scroll is taken over only if there's somewhere to go and the stage fits the window. */
export const canTravel = (distance: number, height: number, windowHeight: number): boolean =>
  distance > 1 && height <= windowHeight;

/** How far across, when the section's top is `top` pixels from the window's. */
export const across = (top: number, distance: number, pace: number): number => clamp(-top * pace, 0, distance);

/** Where each stop comes to rest, from where it starts. */
export const rests = (starts: readonly number[], pad: number, distance: number): number[] =>
  starts.map((start) => clamp(start - pad, 0, distance));

/** The next resting place on (1) or back (-1) from `at`. Stays put at an end. */
export function nextRest(points: readonly number[], at: number, by: -1 | 1): number {
  const beyond = points.filter((point) => (point - at) * by > 1);
  if (!beyond.length) return at;
  return by > 0 ? Math.min(...beyond) : Math.max(...beyond);
}

/** Where to be so that a thing sits in the middle of the view. */
export const centred = (start: number, width: number, view: number, distance: number): number =>
  clamp(start - (view - width) / 2, 0, distance);

/** Where to be after a new measure, so the stop being looked at stays where it is. */
export function kept(before: readonly number[], after: readonly number[], at: number, distance: number): number {
  let i = 0;
  while (i + 1 < before.length && before[i + 1] <= at) i++;
  const moved = i < after.length && i < before.length ? after[i] - before[i] : 0;
  return clamp(at + moved, 0, distance);
}

/**
 * A drifting picture's shift towards the end side, at the start of the travel and at its end. `centre` is its
 * middle along the track. It lags behind: none when it's in the middle of the view.
 */
export function drift(centre: number, width: number, view: number, distance: number): [number, number] {
  const shift = (at: number): number => -clamp((centre - at - view / 2) / view, -1, 1) * DRIFT * width;
  return [shift(0), shift(distance)];
}
