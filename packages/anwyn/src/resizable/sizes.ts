// How big each pane is, in percent, always 100 together. A folded one is 0. Pure.

export interface Limit {
  min: number;
  max: number;
  folds: boolean;
}

const sum = (sizes: readonly number[]): number => sizes.reduce((all, size) => all + size, 0);
/** Too little to see, and what's left over from adding fractions. */
const DUST = 1e-6;

/** Makes them 100 together, keeping their proportions. */
export function whole(sizes: readonly number[]): number[] {
  const all = sum(sizes);
  return all > 0 ? sizes.map((size) => (size / all) * 100) : sizes.map(() => 100 / sizes.length);
}

/** The sizes to start with: those that say, and the rest share what's left. */
export function share(wishes: readonly (number | undefined)[]): number[] {
  const silent = wishes.filter((wish) => wish === undefined).length;
  const left = 100 - sum(wishes.map((wish) => wish ?? 0));
  const each = left > 0 ? left / Math.max(1, silent) : 100 / Math.max(1, wishes.length);
  return whole(wishes.map((wish) => wish ?? each));
}

/** The sizes once some panes have come or gone. The ones that stay keep their proportions. */
export function join(known: readonly (number | undefined)[], wishes: readonly (number | undefined)[]): number[] {
  if (known.every((size) => size === undefined)) return share(wishes);
  const fresh = known.map((size, i) => (size === undefined ? (wishes[i] ?? 100 / known.length) : 0));
  const room = Math.max(0, 100 - sum(fresh));
  const kept = sum(known.map((size) => size ?? 0));
  return whole(known.map((size, i) => (size === undefined ? fresh[i] : kept > 0 ? (size / kept) * room : 0)));
}

/**
 * Pulls the edge after pane `edge` by so much, from where it all was when the pull began: pulled back, everything
 * returns. The pane that's in the way shrinks, and at its smallest pushes on to the next. One that folds holds there
 * first, and is folded once it's pulled half its smallest further. A folded one opens the same way. Without `weight`,
 * as by a key, nothing folds and a folded one opens at once.
 */
export function pull(
  start: readonly number[],
  limits: readonly Limit[],
  edge: number,
  by: number,
  weight = true,
): number[] {
  const before = Array.from({ length: edge + 1 }, (_, i) => edge - i);
  const after = Array.from({ length: start.length - edge - 1 }, (_, i) => edge + 1 + i);
  const [growing, shrinking] = by > 0 ? [before, after] : [after, before];
  const [first] = growing;
  const opens = start[first] === 0;
  if (opens && !limits[first].folds) return [...start];

  const roomFor = (i: number): number => (start[i] === 0 && i !== first ? 0 : Math.max(0, limits[i].max - start[i]));
  const most = sum(growing.map(roomFor));
  let want = Math.min(Math.abs(by), most);
  if (opens) {
    if (weight && want < limits[first].min / 2) return [...start];
    want = Math.max(want, limits[first].min);
    if (want > most + DUST) return [...start];
  }

  const next = [...start];
  let taken = 0;
  for (const i of shrinking) {
    if (want <= DUST) break;
    if (start[i] === 0) continue;
    const { min, folds } = limits[i];
    const part = Math.min(want, Math.max(0, start[i] - min));
    next[i] -= part;
    taken += part;
    want -= part;
    if (!folds || !weight || want <= DUST) continue;
    if (want < min / 2 || taken + next[i] > most + DUST) break;
    taken += next[i];
    want = Math.max(0, want - next[i]);
    next[i] = 0;
  }
  if (opens && taken < limits[first].min - DUST) return [...start];

  for (const i of growing) {
    const part = Math.min(taken, roomFor(i));
    next[i] += part;
    taken -= part;
  }
  return next;
}

/** Gives one pane a size, and the nearest others make up for it. Unchanged if they can't. 0 folds it away. */
export function set(sizes: readonly number[], limits: readonly Limit[], index: number, size: number): number[] {
  const next = [...sizes];
  let left = sizes[index] - size;
  const others = sizes.map((_, i) => i).filter((i) => i !== index && sizes[i] > 0);
  // The ones after it first, then the ones before, nearest first.
  others.sort((a, b) => (a > index ? a - index : 1000 + index - a) - (b > index ? b - index : 1000 + index - b));
  for (const i of others) {
    const { min, max } = limits[i];
    const part = left > 0 ? Math.min(left, Math.max(0, max - next[i])) : Math.max(left, Math.min(0, min - next[i]));
    next[i] += part;
    left -= part;
  }
  next[index] = size + left;
  const short = size === 0 ? next[index] > DUST : next[index] < limits[index].min - DUST;
  return short ? [...sizes] : next.map((each) => (each < DUST ? 0 : each));
}

/**
 * Where an edge is that holds a little at some sizes: within `reach` of one it stays there, and over the same distance
 * again it catches up with the hand.
 */
export function hold(size: number, points: readonly number[], reach: number): number {
  let best = size;
  let near = 2 * reach;
  for (const point of points) {
    const off = size - point;
    const far = Math.abs(off);
    if (far >= near) continue;
    near = far;
    best = point + Math.sign(off) * Math.max(0, far - reach) * 2;
  }
  return best;
}

/** A length in percent of `total` pixels, or null if it isn't one of the kinds it knows. */
export function percent(length: number | string, total: number, em: number, rem: number): number | null {
  if (typeof length === "number") return length;
  const [, number, unit] = /^\s*(\d*\.?\d+)\s*(px|rem|em|%)\s*$/.exec(length) ?? [];
  if (!unit) return null;
  if (unit === "%") return Number(number);
  const px = Number(number) * (unit === "rem" ? rem : unit === "em" ? em : 1);
  return total > 0 ? (px / total) * 100 : 0;
}

/** Fits the least sizes into the room there is, when all of them together are too much. Gives what each is scaled by. */
export const squeeze = (limits: readonly Limit[], sizes: readonly number[]): number =>
  Math.min(1, 100 / Math.max(DUST, sum(limits.map(({ min }, i) => (sizes[i] === 0 ? 0 : min)))));

/** Sizes read back from storage, or null if they don't fit these panes. */
export function parse(text: string | null, count: number): number[] | null {
  try {
    const found: unknown = JSON.parse(text ?? "");
    if (!Array.isArray(found) || found.length !== count) return null;
    const sizes = found.filter((size): size is number => typeof size === "number" && size >= 0 && size <= 100);
    return sizes.length === count && Math.abs(sum(sizes) - 100) < 1 ? whole(sizes) : null;
  } catch {
    return null;
  }
}
