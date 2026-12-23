import { clamp } from "../internal/math";

/** How long the page rests at a stop, moves to the next, and takes to go back to the top. In milliseconds. */
const REST = 1900;
const MOVE = 1900;
const BACK = 2600;
const LEG = REST + MOVE;

const glide = (t: number): number => (t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4);

/** Where the page rests: from its top, in order, never past `end`. Without `stops`, one screen at a time. */
export function planStops(stops: readonly number[] | undefined, end: number, screen: number): number[] {
  if (!(end > 0)) return [0];
  if (stops) {
    const known = stops.filter((stop) => !Number.isNaN(stop)).map((stop) => clamp(stop, 0, end));
    return [...new Set([0, ...known])].sort((a, b) => a - b);
  }
  const plan = [0];
  // A last step of less than a quarter of a screen joins the one before.
  for (let y = screen; y < end - screen / 4; y += screen) plan.push(y);
  plan.push(end);
  return plan;
}

const lengthOf = (stops: readonly number[]): number => (stops.length - 1) * LEG + REST + BACK;

/** How far down the page is after `time` ms of touring its stops, round and round. */
export function tourAt(stops: readonly number[], time: number): number {
  const last = stops.length - 1;
  if (last < 1) return stops[0] ?? 0;
  const t = time % lengthOf(stops);
  const leg = Math.floor(t / LEG);
  if (leg < last) return stops[leg] + (stops[leg + 1] - stops[leg]) * glide(clamp((t - leg * LEG - REST) / MOVE));
  return stops[last] * (1 - glide(clamp((t - last * LEG - REST) / BACK)));
}

/** How much longer the page rests, in ms. 0 while it moves, Infinity if it has nowhere to go. */
export function restLeft(stops: readonly number[], time: number): number {
  const last = stops.length - 1;
  if (last < 1) return Infinity;
  const t = time % lengthOf(stops);
  return Math.max(0, REST - (t - Math.min(Math.floor(t / LEG), last) * LEG));
}
