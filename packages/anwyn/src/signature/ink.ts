// The pen: samples of a hand become nibs of changing width, and nibs become the outline of the ink. Pure.

import { clamp } from "../internal/math";

/** A place the pen has been, and half the width of the line there. */
export interface Nib {
  x: number;
  y: number;
  r: number;
}

export interface Sample {
  x: number;
  y: number;
  /** In milliseconds. */
  t: number;
  /** A real pen's, 0 to 1; 0 when there is none. */
  pressure: number;
}

/** Half widths, in pad units, at weight 1. */
const THIN = 0.8;
const FULL = 2.9;
/** At this speed (units per ms) the line is at its thinnest. */
const FAST = 1.6;
/** How far a new nib goes towards its sample, and its width towards what it should be. */
const FOLLOW = 0.65;
const EASE = 0.3;

export interface Pen {
  nibs: Nib[];
  add: (sample: Sample) => void;
  /** The stroke as it ends: it reaches where the hand stopped, and a tap is a dot. */
  finish: () => Nib[];
}

/** Starts a stroke. Samples closer than `gap` to the last nib are dropped. */
export function createPen(weight: number, gap: number): Pen {
  const nibs: Nib[] = [];
  let time = 0;
  let latest: Sample | null = null;
  return {
    nibs,
    add(sample) {
      latest = sample;
      const last = nibs.at(-1);
      if (!last) {
        nibs.push({ x: sample.x, y: sample.y, r: ((THIN + FULL) / 2) * weight });
        time = sample.t;
        return;
      }
      const far = Math.hypot(sample.x - last.x, sample.y - last.y);
      if (far < gap) return;
      const speed = far / Math.max(1, sample.t - time);
      const firm = sample.pressure > 0 ? clamp(sample.pressure, 0, 1) : 1 - clamp(speed / FAST, 0, 1);
      const wanted = (THIN + (FULL - THIN) * firm) * weight;
      nibs.push({
        x: last.x + (sample.x - last.x) * FOLLOW,
        y: last.y + (sample.y - last.y) * FOLLOW,
        r: last.r + (wanted - last.r) * EASE,
      });
      time = sample.t;
    },
    finish() {
      const last = nibs.at(-1);
      if (!last || !latest) return nibs;
      if (nibs.length === 1) return [{ x: last.x, y: last.y, r: FULL * 0.8 * weight }];
      if (Math.hypot(latest.x - last.x, latest.y - last.y) < 0.5) return nibs;
      return [...nibs, { x: latest.x, y: latest.y, r: last.r }];
    },
  };
}

/** Leaves out the nibs that the line between their neighbours already says, within `slack` units. */
export function thin(nibs: readonly Nib[], slack: number): Nib[] {
  if (nibs.length < 3) return [...nibs];
  const keep = new Set([0, nibs.length - 1]);
  const spans: [number, number][] = [[0, nibs.length - 1]];
  for (let span = spans.pop(); span; span = spans.pop()) {
    const [from, to] = span;
    const a = nibs[from];
    const b = nibs[to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = dx * dx + dy * dy || 1;
    let worst = 0;
    let at = -1;
    for (let i = from + 1; i < to; i++) {
      const p = nibs[i];
      const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / length, 0, 1);
      const off = Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t) + Math.abs(p.r - a.r - (b.r - a.r) * t);
      if (off > worst) [worst, at] = [off, i];
    }
    if (worst <= slack) continue;
    keep.add(at);
    spans.push([from, at], [at, to]);
  }
  return nibs.filter((_, i) => keep.has(i));
}

type Point = readonly [number, number];

/** Numbers in tenths, written as short as SVG allows. */
function write(tenths: number[]): string {
  let out = "";
  for (const n of tenths) {
    const word = String(n / 10).replace(/^(-?)0\./, "$1.");
    out += out && !word.startsWith("-") ? ` ${word}` : word;
  }
  return out;
}

const tenth = (n: number): number => Math.round(n * 10);
const dot = ({ x, y, r }: Nib): string => {
  const size = write([tenth(r), tenth(r)]);
  const across = write([tenth(r) * 2, 0]);
  const back = write([-tenth(r) * 2, 0]);
  return `M${write([tenth(x - r), tenth(y)])}a${size} 0 1 0 ${across}a${size} 0 1 0${back}Z`;
};

/** The ink of one stroke: one closed path, down one side, round the end, back up the other. */
export function outline(nibs: readonly Nib[]): string {
  if (nibs.length === 0) return "";
  if (nibs.length === 1) return dot(nibs[0]);
  const left: Point[] = [];
  const right: Point[] = [];
  let nx = 0;
  let ny = 1;
  for (let i = 0; i < nibs.length; i++) {
    const a = nibs[Math.max(0, i - 1)];
    const b = nibs[Math.min(nibs.length - 1, i + 1)];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    // A hand that turns straight back has no direction: keep the last one.
    if (length > 0.01) [nx, ny] = [(a.y - b.y) / length, (b.x - a.x) / length];
    const { x, y, r } = nibs[i];
    left.push([x + nx * r, y + ny * r]);
    right.push([x - nx * r, y - ny * r]);
  }
  right.reverse();

  let at: Point = [tenth(left[0][0]), tenth(left[0][1])];
  let out = `M${write([...at])}`;
  /** Writes a command whose points are all taken from where the pen is. */
  const go = (command: string, ...points: Point[]): void => {
    const numbers: number[] = [];
    let end = at;
    for (const [x, y] of points) {
      end = [tenth(x), tenth(y)];
      numbers.push(end[0] - at[0], end[1] - at[1]);
    }
    out += `${command}${write(numbers)}`;
    at = end;
  };
  const side = (points: Point[]): void => {
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      const [u, v] = points[i + 1];
      go("q", [x, y], [(x + u) / 2, (y + v) / 2]);
    }
    go("l", points[points.length - 1]);
  };
  const cap = ({ r }: Nib, [x, y]: Point): void => {
    const end: Point = [tenth(x), tenth(y)];
    out += `a${write([tenth(r), tenth(r)])} 0 0 0 ${write([end[0] - at[0], end[1] - at[1]])}`;
    at = end;
  };
  side(left);
  cap(nibs[nibs.length - 1], right[0]);
  side(right);
  cap(nibs[0], left[0]);
  return `${out}Z`;
}
