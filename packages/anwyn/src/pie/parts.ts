import type { PiePart } from "./types";

export interface Part extends PiePart {
  /** Which of the palette's colours it has, from 1, or 0 for the rest put together. */
  ink: number;
}

/** What can't be drawn counts as nothing. */
const sizeOf = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0);

/** At most `most` parts: the smallest go together at the end. The others keep their order. */
export function partsOf(data: readonly PiePart[], most: number, other: string): Part[] {
  const all = data.map((part) => ({ ...part, value: sizeOf(part.value) }));
  const room = Math.max(2, Math.floor(most) || 6);
  if (all.length <= room) return all.map((part, i) => ({ ...part, ink: (i % 6) + 1 }));
  const kept = new Set([...all].sort((a, b) => b.value - a.value).slice(0, room - 1));
  const rest = all.filter((part) => !kept.has(part)).reduce((sum, { value }) => sum + value, 0);
  return [
    ...all.filter((part) => kept.has(part)).map((part, i) => ({ ...part, ink: (i % 6) + 1 })),
    { id: "anwyn-other", name: other, value: rest, ink: 0 },
  ];
}

/**
 * Shares as whole percents that add up to 100: rounded down, and what's left over given to those that lost the most.
 */
export function percents(values: readonly number[]): number[] {
  const sum = values.reduce((a, b) => a + b, 0);
  if (sum <= 0) return values.map(() => 0);
  const exact = values.map((value) => (value / sum) * 100);
  const whole = exact.map((value) => Math.floor(value + 1e-9));
  const left = 100 - whole.reduce((a, b) => a + b, 0);
  exact
    .map((value, i) => ({ i, lost: value - whole[i] }))
    .sort((a, b) => b.lost - a.lost)
    .slice(0, left)
    .forEach(({ i }) => whole[i]++);
  return whole;
}

const f = (n: number): string => String(Math.round(n * 100) / 100);

/** A slice between two turns (0 to 1, from the top, clockwise), with half of `gap` left free on each side. */
export function slicePath(from: number, to: number, outer: number, inner: number, gap: number): string {
  if (to - from <= 0) return "";
  const at = (turn: number, r: number): string => {
    const angle = (turn - 0.25) * 2 * Math.PI;
    return `${f(Math.cos(angle) * r)},${f(Math.sin(angle) * r)}`;
  };
  if (to - from > 0.9999) {
    const ring = (r: number): string =>
      `M${at(0, r)}A${f(r)},${f(r)} 0 1 1 ${at(0.5, r)}A${f(r)},${f(r)} 0 1 1 ${at(0, r)}Z`;
    return inner > 0 ? ring(outer) + ring(inner) : ring(outer);
  }
  const middle = (from + to) / 2;
  // The gap is as wide at the hole as at the rim. A slice thinner than it keeps a hair of itself.
  const side = (r: number): [number, number] => {
    const free = Math.min(gap / 2 / (2 * Math.PI * r), (to - from) * 0.45);
    return [from + free, to - free];
  };
  const [a, b] = side(outer);
  const large = b - a > 0.5 ? 1 : 0;
  const rim = `${at(a, outer)}A${f(outer)},${f(outer)} 0 ${large} 1 ${at(b, outer)}`;
  if (inner <= 0) {
    const half = Math.sin(Math.min(0.25, (to - from) / 2) * 2 * Math.PI);
    return `M${at(middle, Math.min(outer * 0.5, gap / 2 / Math.max(half, 0.01)))}L${rim}Z`;
  }
  const [c, d] = side(inner);
  return `M${rim}L${at(d, inner)}A${f(inner)},${f(inner)} 0 ${d - c > 0.5 ? 1 : 0} 0 ${at(c, inner)}Z`;
}
