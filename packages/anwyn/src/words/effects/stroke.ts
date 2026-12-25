// The way a hand draws with a felt tip: a line with a wobble, thick where it's slow, thin where it lifts.
import { TAU, clamp, lerp, smoothstep } from "../../internal/math";
import type { WordsMark } from "../types";

export interface Dot {
  x: number;
  y: number;
  /** Half the width of the line here. */
  r: number;
}
export interface Stroke {
  dots: Dot[];
  length: number;
}

/** A slow waver: a few long waves that never line up. From -1 to 1. */
export function waver(random: () => number): (t: number) => number {
  const waves = [1.1, 2.3, 4.1].map((f) => ({ f: f * lerp(0.8, 1.25, random()), p: random() * TAU, a: 1 / f }));
  const all = waves.reduce((sum, { a }) => sum + a, 0);
  return (t) => waves.reduce((sum, { f, p, a }) => sum + a * Math.sin(t * f * TAU + p), 0) / all;
}

function strokeOf(count: number, at: (t: number) => Dot): Stroke {
  const dots = Array.from({ length: count + 1 }, (_, i) => at(i / count));
  let length = 0;
  for (let i = 1; i < dots.length; i++) length += Math.hypot(dots[i].x - dots[i - 1].x, dots[i].y - dots[i - 1].y);
  return { dots, length };
}

/** The strokes of a mark on a word `w` by `h`, with its baseline at `base` and letters of `em`. */
export function strokesOf(
  mark: WordsMark,
  { w, h, base, em }: { w: number; h: number; base: number; em: number },
  random: () => number,
): Stroke[] {
  const a = waver(random);
  const b = waver(random);
  const thick = Math.max(1.1, em * 0.036);
  if (mark === "over") {
    // One pass of a broad chisel tip: straight sides, a little uphill.
    const r = em * 0.47;
    const mid = base - em * 0.29;
    const tilt = Math.min(em * 0.05, w * 0.012);
    return [
      strokeOf(28, (t) => ({
        x: lerp(-em * 0.1, w + em * 0.13, t),
        y: mid + lerp(tilt, -tilt, t) + a(t * 0.7) * em * 0.018,
        r: r * (1 + b(t) * 0.025),
      })),
    ];
  }
  if (mark === "around") {
    // Once round and a bit more, not quite meeting, from the upper left.
    const rx = w / 2 + em * lerp(0.22, 0.3, clamp(w / (em * 5)));
    const ry = em * 0.68;
    const cy = base - em * 0.27;
    const start = -2.2;
    const turn = TAU * 1.13;
    const at = (t: number): Dot => {
      const angle = start - t * turn;
      const grow = lerp(0.93, 1.07, t) + a(t) * 0.02;
      // A flattened ellipse: a hand goes round words, not round a ball.
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const flat = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.84;
      return {
        x: w / 2 + flat(c) * rx * grow,
        y: cy + flat(s) * ry * grow * (1 + b(t) * 0.04) - c * em * 0.05,
        r: thick * (0.8 + 0.3 * Math.abs(s) + 0.22 * b(t * 1.7)) * lift(t, 0.02, 0.09),
      };
    };
    return [strokeOf(70, (t) => at(t * 0.62)), strokeOf(46, (t) => at(0.6 + t * 0.4))];
  }
  // Under: out in one sweep, a tight turn, and a shorter one back.
  const y = Math.min(base + em * 0.2, h + em * 0.06);
  const out = w + em * 0.1;
  const back = w * lerp(0.42, 0.2, clamp(w / (em * 6)));
  const drop = em * 0.1;
  return [
    strokeOf(48, (t) => ({
      x: lerp(-em * 0.06, out, t),
      y: y - Math.sin(t * Math.PI) * em * 0.035 - t * em * 0.03 + a(t) * em * 0.016,
      r: thick * (1.12 + 0.2 * b(t) - 0.2 * Math.sin(t * Math.PI)) * lift(t, 0.03, 0),
    })),
    strokeOf(40, (t) => {
      const turn = smoothstep(0, 0.14, t);
      return {
        x: lerp(out, back, t) + Math.sin(turn * Math.PI) * em * 0.05,
        y: y - em * 0.03 + a(1) * em * 0.016 + turn * drop + a(1 + t) * em * 0.014 - t * em * 0.015,
        r: thick * (1.02 + 0.18 * b(1 + t)) * lift(t, 0, 0.45),
      };
    }),
  ];
}

/** Pressed down at once and lifted slowly: from a point to full to a point. */
function lift(t: number, on: number, off: number): number {
  const down = on ? lerp(0.55, 1, smoothstep(0, on, t)) : 1;
  return down * (off ? lerp(0.14, 1, smoothstep(0, off, 1 - t)) : 1);
}

const n = (value: number): string => String(Math.round(value * 100) / 100);

/** The line down the middle, for the mask that uncovers it. */
export const middle = ({ dots }: Stroke): string =>
  dots.map(({ x, y }, i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("");

/** The outline of the stroke: along one side and back along the other. A chisel tip has slanted ends. */
export function outline({ dots }: Stroke, chisel = false): string {
  const one: string[] = [];
  const other: string[] = [];
  dots.forEach((dot, i) => {
    const p = dots[Math.max(0, i - 1)];
    const q = dots[Math.min(dots.length - 1, i + 1)];
    const long = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = chisel ? 0.16 : -(q.y - p.y) / long;
    const ny = chisel ? -1 : (q.x - p.x) / long;
    one.push(`${n(dot.x + nx * dot.r)} ${n(dot.y + ny * dot.r)}`);
    other.unshift(`${n(dot.x - nx * dot.r)} ${n(dot.y - ny * dot.r)}`);
  });
  return `M${one.join("L")}L${other.join("L")}Z`;
}
