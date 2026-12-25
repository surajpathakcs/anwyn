// What each kind of light looks like at a moment: how bright, and how hot, at a few places along the edge.
import { TAU, clamp, lerp, smoothstep } from "../internal/math";
import type { Perimeter } from "./perimeter";

/** At `s` px along the edge. `heat` goes from the colour of the light to nearly white. */
export interface Stop {
  s: number;
  alpha: number;
  heat: number;
}
/** Light that falls on what's beside the edge: the page, and the element itself. */
export interface Spill {
  s: number;
  alpha: number;
  size: number;
  heat?: number;
}
export interface Light {
  /** Each a run of places in order, dark at both ends: at most eight, or a browser blurs them together. */
  runs: Stop[][];
  spills: Spill[];
  /** How bright the whole edge is, evenly. */
  base: number;
}

/** Px in a second at pace 1. */
export const SPEED = 240;

/** A slow unevenness, the same at the same place: no edge is polished alike all along. From 0 to 1. */
const uneven = (s: number, k: number): number =>
  0.5 + 0.25 * Math.sin(s / 37 + k) + 0.25 * Math.sin(s / 14.3 + k * 2.7);

/** `head` px walked. `close`, from 0 to 1, draws the tail out until it meets the front, and evens it all. */
export function glint(edge: Perimeter, head: number, close = 0): Light {
  const own = Math.min(210, edge.length * 0.36);
  // The light flares in a round corner, where some part of the curve always faces it.
  const flare = edge.bend(head);
  const bright = lerp(0.8 + 0.2 * flare - 0.1 * uneven(head, 1), 0.85, close);
  const front = Math.min(lerp(5, 10, flare), own * 0.2);
  const tail = lerp(own, edge.length - front, close);
  const hot = Math.min(lerp(7, 15, flare), tail * 0.15);
  const at = (back: number, alpha: number, heat: number): Stop => ({
    s: head - back,
    alpha: lerp(alpha * bright, 0.85, close * smoothstep(0, 0.2, back / tail) * smoothstep(1, 0.96, back / tail)),
    heat: heat * (1 - close * 0.7),
  });
  return {
    runs: [
      [
        at(tail, 0, 0),
        at(tail * 0.62, 0.13, 0),
        at(tail * 0.3, 0.42, 0.05),
        at(Math.max(hot * 1.6, tail * 0.1), 0.8, 0.3),
        at(hot * 0.5, 1, 1),
        at(0, 1, 1),
        at(-front, 0, 0.6),
      ],
    ],
    spills: [
      // The spark itself, too bright for the edge to hold; then what it lights as it passes.
      { s: head - 2, alpha: lerp(0.75, 1, flare) * (1 - close), size: lerp(8, 13, flare), heat: 1 },
      { s: head - 4, alpha: (0.42 + 0.3 * flare) * (1 - close), size: lerp(26, 38, flare) },
      { s: head - tail * 0.16, alpha: 0.2 * (1 - close), size: 30 },
      { s: head - tail * 0.32, alpha: 0.1 * (1 - close), size: 26 },
    ],
    base: 0.16 + 0.5 * close,
  };
}

/** A broad, soft light with its middle at `s`. */
const patch = (s: number, reach: number, alpha: number, heat: number): Stop[] =>
  [-1, -0.62, -0.28, 0, 0.28, 0.62, 1].map((k) => {
    const near = (1 + Math.cos(k * Math.PI)) / 2;
    return { s: s + k * reach, alpha: alpha * near, heat: heat * near ** 3 };
  });

/** Two warm places wander, one each way, and draw breath like coals do: slowly in, a little unsteady, never alike. */
export function ember(edge: Perimeter, time: number): Light {
  const { length } = edge;
  const places = [
    { s: length * 0.12 + time * 17, k: 0 },
    { s: length * 0.62 - time * 11, k: 2.1 },
  ];
  const runs: Stop[][] = [];
  const spills: Spill[] = [];
  for (const { s, k } of places) {
    const breath = 0.5 + 0.5 * Math.sin(time * 1.15 + k * 1.9);
    const flicker = Math.sin(time * 7.3 + k) * Math.sin(time * 4.1 + k * 3) * 0.08;
    const glow = clamp(0.48 + 0.42 * breath + flicker);
    const reach = Math.min(length * 0.23, 170) * (0.85 + 0.25 * breath);
    runs.push(patch(s, reach, glow, 0.62 * glow));
    spills.push({ s, alpha: 0.5 * glow, size: 36 + 12 * breath });
  }
  return { runs, spills, base: 0.26 + 0.05 * Math.sin(time * 0.9) };
}

/** Seconds from low water to low water. */
const TIDE = 5.2;

/** Light comes in from the foot, up both sides, meets at the top, stands a moment, and goes out again. */
export function tide(edge: Perimeter, time: number): Light {
  const t = (time / TIDE) % 1;
  const level = 0.5 - 0.5 * Math.cos(clamp(t / 0.94) * TAU);
  // Water never comes evenly: it laps.
  const high = clamp(0.05 + 0.95 * level + 0.018 * Math.sin(time * 3.4) * Math.sin(level * Math.PI));
  const reach = high * edge.length * 0.499;
  const foam = Math.min(26, reach * 0.4);
  const rising = t < 0.47 ? 1 : 0.45;
  const lit = 0.35 + 0.5 * level;
  return {
    runs: [
      [
        { s: -reach, alpha: 0, heat: 0.5 },
        { s: -reach + foam * 0.4, alpha: 0.55 + 0.45 * rising, heat: 0.8 * rising },
        { s: -reach + foam * 1.6, alpha: lit, heat: 0.12 },
        { s: 0, alpha: lit * 0.75, heat: 0 },
        { s: reach - foam * 1.6, alpha: lit, heat: 0.12 },
        { s: reach - foam * 0.4, alpha: 0.55 + 0.45 * rising, heat: 0.8 * rising },
        { s: reach, alpha: 0, heat: 0.5 },
      ],
    ],
    spills: [
      { s: -reach + foam * 0.4, alpha: 0.5 * rising, size: 8, heat: 0.8 },
      { s: reach - foam * 0.4, alpha: 0.5 * rising, size: 8, heat: 0.8 },
      { s: -reach + foam * 0.5, alpha: 0.38 * rising, size: 38 },
      { s: reach - foam * 0.5, alpha: 0.38 * rising, size: 38 },
    ],
    base: 0.14,
  };
}

/** The edge nearest a lamp: close by it is small and hot, further off broad and faint. */
export function lamp(edge: Perimeter, s: number, away: number): Light {
  const near = 1 - smoothstep(0, 150, away);
  const reach = Math.min(edge.length * 0.3, 70 + away * 0.9);
  return {
    runs: [patch(s, reach, near, 0.9 * near ** 1.6)],
    spills: [{ s, alpha: 0.4 * near ** 1.5, size: 42 }],
    base: 0,
  };
}

/** For reduced motion: the edge is lit, a little more towards the upper left, where daylight comes from. */
export function calm(edge: Perimeter): Light {
  const s = edge.near(-1e4, -1e4).s;
  return { runs: [patch(s, edge.length * 0.4, 0.55, 0.3)], spills: [], base: 0.55 };
}
