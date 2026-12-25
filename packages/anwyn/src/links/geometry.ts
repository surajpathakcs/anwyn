// Where a link leaves and arrives, and the way it goes between. Pure. Lines are flat lists: x, y, x, y.
import type { LinksShape } from "./types";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Line = number[];
/** Which way a side looks. */
export type Way = readonly [x: number, y: number];

const RIGHT: Way = [1, 0];
const LEFT: Way = [-1, 0];
const DOWN: Way = [0, 1];
const UP: Way = [0, -1];

/** Steps in a line. Enough for a bend across a whole page. */
export const STEPS = 40;
/** Between two links at one side of a node, at most. */
const APART = 18;
const ROUND = 14;

/** The two sides that look at each other. `was` keeps it from flickering between two that are as good. */
export function sidesOf(a: Box, b: Box, was?: Way): readonly [Way, Way] {
  const across = Math.max(b.x - a.x - a.w, a.x - b.x - b.w);
  const along = Math.max(b.y - a.y - a.h, a.y - b.y - b.h);
  // Side by side comes first: that's how a thread hangs best.
  const lean = was ? (was[0] ? 12 : -12) : 0;
  const isAcross = across + lean > 28 || across + lean >= along;
  if (isAcross) return b.x + b.w / 2 >= a.x + a.w / 2 ? [RIGHT, LEFT] : [LEFT, RIGHT];
  return b.y + b.h / 2 >= a.y + a.h / 2 ? [DOWN, UP] : [UP, DOWN];
}

/** Where links leave a side, as shares of the node's width and height from its middle, in the order `toward` gives. */
export function ports(box: Box, way: Way, toward: readonly number[]): (readonly [number, number])[] {
  const size = way[0] ? box.h : box.w;
  const gap = Math.min(APART, Math.max(0, size - 16) / toward.length);
  const order = toward.map((at, i) => ({ at, i })).sort((a, b) => a.at - b.at || a.i - b.i);
  const out: (readonly [number, number])[] = [];
  order.forEach(({ i }, place) => {
    const off = ((place - (toward.length - 1) / 2) * gap) / (size || 1);
    out[i] = way[0] ? [way[0] / 2, off] : [off, way[1] / 2];
  });
  return out;
}

/** How far a thread hangs between two points, at rest. One that goes straight down hangs straight. */
export function sagOf(dx: number, dy: number): number {
  const across = Math.abs(dx);
  const far = Math.hypot(dx, dy) || 1;
  return Math.min(64, across * 0.2) * (0.35 + (0.65 * across) / far);
}

/** The way from (ax, ay) to (bx, by), at rest. */
export function lineOf(shape: LinksShape, ax: number, ay: number, bx: number, by: number, way: Way, sag: number): Line {
  if (shape === "step") return stepLine(ax, ay, bx, by, way);
  const out: Line = [];
  const dx = bx - ax;
  const dy = by - ay;
  // The handles of a curve: out of one side, into the other.
  const reach = Math.max(16, Math.min(180, Math.abs(way[0] ? dx : dy) * 0.5 + Math.abs(way[0] ? dy : dx) * 0.08));
  for (let i = 0; i <= STEPS; i++) {
    const s = i / STEPS;
    if (shape === "thread") {
      out.push(ax + dx * s, ay + dy * s + 4 * sag * s * (1 - s));
      continue;
    }
    const r = 1 - s;
    const [p, q, u, v] = [r * r * r, 3 * r * r * s, 3 * r * s * s, s * s * s];
    out.push(
      (p + q) * ax + (u + v) * bx + (q - u) * way[0] * reach,
      (p + q) * ay + (u + v) * by + (q - u) * way[1] * reach,
    );
  }
  return out;
}

function stepLine(ax: number, ay: number, bx: number, by: number, way: Way): Line {
  // Worked out as if it went across, and turned if it goes down.
  const flat = way[0] !== 0;
  const [a0, a1, b0, b1] = flat ? [ax, ay, bx, by] : [ay, ax, by, bx];
  const mid = (a0 + b0) / 2;
  const [first, turn] = [Math.sign(mid - a0) || 1, Math.sign(b1 - a1)];
  const r = Math.min(ROUND, Math.abs(b1 - a1) / 2, Math.abs(mid - a0));
  const out: Line = [];
  const put = (along: number, side: number): void => {
    if (flat) out.push(along, side);
    else out.push(side, along);
  };
  put(a0, a1);
  if (r > 0.5) {
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6) * (Math.PI / 2);
      put(mid - first * r * (1 - Math.sin(t)), a1 + turn * r * (1 - Math.cos(t)));
    }
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6) * (Math.PI / 2);
      put(mid + first * r * (1 - Math.cos(t)), b1 - turn * r * (1 - Math.sin(t)));
    }
  } else {
    put(mid, a1);
    put(mid, b1);
  }
  put(b0, b1);
  return out;
}

/** What hangs from a node when a thread has come apart: a loose end, out of its side and down. */
export function looseEnd(x: number, y: number, way: Way, far: number, lean: number): Line {
  const reach = Math.min(54, far * 0.24);
  const drop = Math.min(66, far * 0.3) * (way[1] > 0 ? 0.35 : 1);
  const out: Line = [];
  for (let i = 0; i <= STEPS / 2; i++) {
    const s = i / (STEPS / 2);
    const off = reach * s * (1.25 - 0.45 * s);
    const side = way[1] ? lean * 16 * s * s : 0;
    out.push(x + way[0] * off + side, y + way[1] * off + drop * s * s);
  }
  return out;
}

/** How far along each point is, in px. The last is the length of it all. */
export function measure(line: Line): number[] {
  const out = [0];
  for (let i = 2; i < line.length; i += 2)
    out.push(out[out.length - 1] + Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]));
  return out;
}

export function pointAt(line: Line, lengths: readonly number[], at: number): readonly [number, number] {
  const last = lengths.length - 1;
  let i = 1;
  while (i < last && lengths[i] < at) i++;
  const span = lengths[i] - lengths[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (at - lengths[i - 1]) / span));
  const k = i * 2;
  return [line[k - 2] + (line[k] - line[k - 2]) * t, line[k - 1] + (line[k + 1] - line[k - 1]) * t];
}

const px = (n: number): string => String(Math.round(n * 10) / 10);

/** The part of a line from `from` to `to`, in px along it, as a path. Empty if there's nothing of it. */
export function pathOf(line: Line, lengths: readonly number[], from = 0, to = Infinity): string {
  const end = Math.min(to, lengths[lengths.length - 1]);
  const start = Math.max(0, from);
  if (end <= start) return "";
  const a = pointAt(line, lengths, start);
  const b = pointAt(line, lengths, end);
  let d = `M${px(a[0])} ${px(a[1])}`;
  for (let i = 1; i < lengths.length - 1; i++)
    if (lengths[i] > start && lengths[i] < end) d += `L${px(line[i * 2])} ${px(line[i * 2 + 1])}`;
  return `${d}L${px(b[0])} ${px(b[1])}`;
}
