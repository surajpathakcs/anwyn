import { mulberry32, TAU } from "../internal/math";
import { MOST } from "./shared";

/** Hills one behind the other, the furthest first. Heights in px over a line at some share of the way down. */
export interface Ridge {
  /** 0 at the top to 1 at the bottom. */
  line: number;
  tall: number;
  /** How long its longest wave is, as an angle for each px, and where it begins. */
  wave: number;
  from: number;
}
export const RIDGES = 5;

export function ridges(seed: number): Ridge[] {
  const random = mulberry32(seed * 7919 + 13);
  return Array.from({ length: RIDGES }, (_, i) => ({
    line: 0.4 + 0.125 * i + 0.03 * (random() - 0.5),
    tall: 34 + 11 * i + 14 * random(),
    wave: 0.0062 - 0.0007 * i + 0.0012 * random(),
    from: random() * TAU,
  }));
}

/** The height of a ridge at x. mist.ts has the same sum, so that the still picture and the drawing agree. */
export const heightAt = ({ tall, wave, from }: Ridge, x: number): number =>
  tall *
  (Math.sin(x * wave + from) +
    0.5 * Math.sin(x * wave * 2.17 + from * 2.3) +
    0.26 * Math.sin(x * wave * 4.73 + from * 3.1) +
    0.12 * Math.sin(x * wave * 9.7 + from * 5.3));

export const ridgeThings = (seed: number): { a: number[]; b: number[] } => {
  const all = ridges(seed);
  const a = all.flatMap(({ line, tall, wave, from }) => [line, tall, wave, from]);
  return { a, b: new Array<number>(MOST * 4).fill(0) };
};
