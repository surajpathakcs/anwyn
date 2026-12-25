// The way round a box with round corners, by the px walked: clockwise, from the middle of the foot.
import { DEG, TAU, clamp } from "../internal/math";

export interface Point {
  x: number;
  y: number;
}
export interface Perimeter {
  length: number;
  /** From the middle of the box. Any number of times round. */
  at: (s: number) => Point;
  /** The direction from the middle, in degrees as a conic gradient counts them. It only ever grows with `s`. */
  angle: (s: number) => number;
  /** 1 in the middle of a round corner, 0 on the straight. */
  bend: (s: number) => number;
  /** The place on the edge nearest to a point, and how far that is. */
  near: (x: number, y: number) => { s: number; away: number };
}

/** Corners as CSS has them: top left, top right, bottom right, bottom left. */
export type Corners = readonly [number, number, number, number];

const loop = (s: number, length: number): number => ((s % length) + length) % length;

export function perimeterOf(width: number, height: number, corners: Corners): Perimeter {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  // Corners too big for their sides all shrink together, as in CSS.
  const [a, b, c, d] = corners.map((r) => Math.max(0, r));
  const fit = Math.min(1, w / (a + b || 1), h / (b + c || 1), w / (c + d || 1), h / (d + a || 1));
  const [tl, tr, br, bl] = [a, b, c, d].map((r) => r * fit);
  const [x, y] = [w / 2, h / 2];

  interface Piece {
    from: number;
    length: number;
    at: (t: number) => Point;
    round: boolean;
  }
  const pieces: Piece[] = [];
  let total = 0;
  const add = (length: number, round: boolean, at: (t: number) => Point): void => {
    if (length <= 0) return;
    pieces.push({ from: total, length, at, round });
    total += length;
  };
  const line = (x1: number, y1: number, x2: number, y2: number): void =>
    add(Math.hypot(x2 - x1, y2 - y1), false, (t) => ({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t }));
  const arc = (cx: number, cy: number, r: number, start: number): void =>
    add((r * TAU) / 4, true, (t) => ({
      x: cx + r * Math.cos((start + 90 * t) * DEG),
      y: cy + r * Math.sin((start + 90 * t) * DEG),
    }));
  line(0, y, -x + bl, y);
  arc(-x + bl, y - bl, bl, 90);
  line(-x, y - bl, -x, -y + tl);
  arc(-x + tl, -y + tl, tl, 180);
  line(-x + tl, -y, x - tr, -y);
  arc(x - tr, -y + tr, tr, 270);
  line(x, -y + tr, x, y - br);
  arc(x - br, y - br, br, 0);
  line(x - br, y, 0, y);

  const pieceAt = (s: number): { piece: Piece; t: number } => {
    const on = loop(s, total);
    const piece = pieces.findLast((p) => p.from <= on) ?? pieces[0];
    return { piece, t: clamp((on - piece.from) / piece.length) };
  };
  const at = (s: number): Point => {
    const { piece, t } = pieceAt(s);
    return piece.at(t);
  };
  return {
    length: total,
    at,
    angle(s) {
      const p = at(s);
      // Down is 180 degrees, and that is where the way begins.
      const turned = loop(Math.atan2(p.x, -p.y) / DEG - 180, 360);
      const on = loop(s, total) / total;
      // Just before the end it may come out as 0, and just after the start as 360.
      const whole = on > 0.75 && turned < 90 ? turned + 360 : on < 0.25 && turned > 270 ? turned - 360 : turned;
      return whole + Math.floor(s / total) * 360 + 180;
    },
    bend(s) {
      const { piece, t } = pieceAt(s);
      return piece.round ? Math.sin(t * Math.PI) : 0;
    },
    near(px, py) {
      let best = { s: 0, away: Infinity };
      const look = (s: number): void => {
        const p = at(s);
        const away = Math.hypot(p.x - px, p.y - py);
        if (away < best.away) best = { s, away };
      };
      for (let i = 0; i < 64; i++) look((i / 64) * total);
      for (let step = total / 128; step > 0.25; step /= 2) {
        const { s } = best;
        look(s - step);
        look(s + step);
      }
      return { s: loop(best.s, total), away: best.away };
    },
  };
}

/** The short way round from one place to another, in px: positive is clockwise. */
export function shortWay(from: number, to: number, length: number): number {
  const way = loop(to - from, length);
  return way > length / 2 ? way - length : way;
}
