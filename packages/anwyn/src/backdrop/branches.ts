import { mulberry32 } from "../internal/math";
import { MOST } from "./shared";

/** One branch whose shadow lies on the wall. All in px and radians, y down. */
export interface Branch {
  x: number;
  y: number;
  angle: number;
  length: number;
  /** How it bends: sideways px for each px along, squared. */
  curve: number;
  leaf: number;
  /** How soft its shadow is: what's further from the wall is softer. */
  soft: number;
  phase: number;
}
/** Px along the stem from one leaf to the next. */
export const gapOf = (leaf: number): number => leaf * 0.21;

/** The branches of a tree that stands to the upper left, thinning out to the right, for a wall this wide. */
export function branches(seed: number, width: number): Branch[] {
  const random = mulberry32(seed * 104729 + 7);
  const all: Branch[] = [];
  let x = -190;
  for (let i = 0; i < MOST; i++) {
    // Far ones first in each three: they're wide, pale and soft, and the sharp ones lie among them.
    const near = [0.15, 1, 0.55][i % 3];
    const size = 1.5 - 0.62 * near;
    all.push({
      x: x + 60 * random(),
      y: -70 - 60 * random() + (i < 3 ? 110 * i : 0),
      angle: 0.5 + 0.62 * random() + Math.min(0.35, i * 0.03),
      length: (430 + 260 * random()) * (0.8 + 0.25 * size) * (i > 6 ? 0.78 : 1),
      curve: (0.00025 + 0.0006 * random()) * (random() < 0.3 ? -0.6 : 1),
      leaf: (82 + 28 * random()) * size,
      soft: 2.5 + 22 * (1 - near) ** 1.3,
      phase: random() * 6.28,
    });
    x += 95 + 22 * i + 60 * random();
  }
  return all.filter((branch) => branch.x < width + 60);
}

export function branchThings(seed: number, width: number): { a: number[]; b: number[] } {
  const all = branches(seed, width);
  return {
    a: all.flatMap(({ x, y, angle, length }) => [x, y, angle, length]),
    b: all.flatMap(({ curve, leaf, soft, phase }) => [curve, leaf, soft, phase]),
  };
}

const r1 = (n: number): string => String(Math.round(n * 10) / 10);
/** A branch's leaves at rest, as an SVG path: the same leaves that leaves.ts draws. */
export function leafPath({ x, y, angle, length, curve, leaf, phase }: Branch): string {
  const gap = gapOf(leaf);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  /** From px along the stem and across it to px on the wall. */
  const put = (lu: number, across: number): string => {
    const lv = across + curve * lu * lu;
    return `${r1(x + lu * c - lv * s)} ${r1(y + lu * s + lv * c)}`;
  };
  const thick = (2.6 * leaf) / 80;
  let d = `M${put(0, -thick)}`;
  for (let i = 1; i <= 6; i++) d += `L${put((length * i) / 6, -thick * (1 - 0.13 * i))}`;
  for (let i = 6; i >= 0; i--) d += `L${put((length * i) / 6, thick * (1 - 0.13 * i))}`;
  d += "Z";
  for (let i = 0; (i + 0.5) * gap < length; i++) {
    const u = (i + 0.5) * gap;
    const share = u / length;
    const [one, two] = [Math.sin(i * 2.7 + phase * 5), Math.sin(i * 4.3 + phase * 3)];
    const grown = 0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, share * 0.9 + 0.12));
    const long = leaf * grown * (1 - 0.4 * share) * (1 + 0.24 * two);
    const lean = (i % 2 ? -1 : 1) * (0.98 - 0.5 * share) + one * 0.36;
    const tip = (along: number, across: number): string =>
      put(u + along * Math.cos(lean) - across * Math.sin(lean), along * Math.sin(lean) + across * Math.cos(lean));
    const w = long * 0.26;
    d += `M${tip(0, 0)}Q${tip(long * 0.4, w)} ${tip(long, 0)}Q${tip(long * 0.4, -w)} ${tip(0, 0)}Z`;
  }
  return d;
}
