// The mathematics of a ball seen from far away. x runs to lng 90 E, y to the north pole, z to lng 0.
import { clamp, DEG } from "../internal/math";
import type { GlobeLight, GlobePlace, GlobeRoute } from "./types";

export type Vec = readonly [number, number, number];
/** The point of the world in the middle of the picture, in degrees. */
export interface Facing {
  lat: number;
  lng: number;
}
/** Right, up and towards you, as directions in the world. */
export type Axes = readonly [right: Vec, up: Vec, out: Vec];

export const toVec = (lat: number, lng: number): Vec => {
  const c = Math.cos(lat * DEG);
  return [c * Math.sin(lng * DEG), Math.sin(lat * DEG), c * Math.cos(lng * DEG)];
};
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The same angle between -180 and 180. */
export const wrap = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

export function axes({ lat, lng }: Facing): Axes {
  const out = toVec(lat, lng);
  const right: Vec = [Math.cos(lng * DEG), 0, -Math.sin(lng * DEG)];
  return [right, toVec(lat + 90, lng), out];
}

/** On the picture, in radii from the middle, y up. The third is towards you: behind the world when below 0. */
export const project = (v: Vec, [right, up, out]: Axes): Vec => [dot(v, right), dot(v, up), dot(v, out)];

/** The place the sun stands straight above, to within a few hundredths of a degree. */
export function sunAt(ms: number): Facing {
  const d = ms / 86400000 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * DEG;
  const long = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const tilt = (23.439 - 0.00000036 * d) * DEG;
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(long), Math.cos(long));
  const sidereal = (18.697374558 + 24.06570982441908 * d) * 15;
  return { lat: Math.asin(Math.sin(tilt) * Math.sin(long)) / DEG, lng: wrap(ra / DEG - sidereal) };
}

/** Sunset as everyone counts it, with the bending of the air; and the end of the light you can still read by. */
export function lightAt(place: Vec, sun: Vec): GlobeLight {
  const height = Math.asin(clamp(dot(place, sun), -1, 1)) / DEG;
  return height > -0.833 ? "day" : height > -6 ? "dusk" : "night";
}

/** The middle of some places, or the Atlantic's side of the world when there are none. */
export function middle(places: readonly (readonly [number, number])[]): Facing {
  const sum = [0, 0, 0];
  for (const [lat, lng] of places) toVec(lat, lng).forEach((n, i) => (sum[i] += n));
  const [x, y, z] = sum;
  if (Math.hypot(x, y, z) < 0.05 * Math.max(1, places.length)) return { lat: 18, lng: 8 };
  return face(Math.atan2(y, Math.hypot(x, z)) / DEG, Math.atan2(x, z) / DEG);
}

/** How the world is held to look at a place: near the poles it leans less than it could, so that it stays upright. */
export const face = (lat: number, lng: number): Facing => ({ lat: clamp(lat * 0.8, -50, 50), lng: wrap(lng) });

export const ARC_STEPS = 56;
/** Points along the way between two places, lifted off the ground in the middle, more the further it goes. */
export function arc(a: Vec, b: Vec): { air: Vec[]; ground: Vec[] } {
  const angle = Math.acos(clamp(dot(a, b), -1, 1));
  const lift = 0.015 + 0.24 * (angle / Math.PI) ** 1.15;
  const s = Math.sin(angle);
  const air: Vec[] = [];
  const ground: Vec[] = [];
  for (let i = 0; i <= ARC_STEPS; i++) {
    const t = i / ARC_STEPS;
    // Two ends of the world, or one place twice, have no one way between them: straight through is as good as any.
    const p = s < 1e-6 ? 1 - t : Math.sin((1 - t) * angle) / s;
    const q = s < 1e-6 ? t : Math.sin(t * angle) / s;
    const v = [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
    const n = Math.hypot(v[0], v[1], v[2]) || 1;
    const up = 1 + lift * Math.sin(Math.PI * t);
    ground.push([v[0] / n, v[1] / n, v[2] / n]);
    air.push([(v[0] / n) * up, (v[1] / n) * up, (v[2] / n) * up]);
  }
  return { air, ground };
}

/** The part of a line that isn't behind the world, up to `share` of its way, as an SVG path in radii. */
export function linePath(points: readonly Vec[], view: Axes, share: number): string {
  let d = "";
  let pen = false;
  const end = share * (points.length - 1);
  for (let i = 0; i <= Math.ceil(end); i++) {
    let v = points[Math.min(i, points.length - 1)];
    if (i > end && i > 0) {
      const from = points[i - 1];
      const t = end - (i - 1);
      v = [from[0] + (v[0] - from[0]) * t, from[1] + (v[1] - from[1]) * t, from[2] + (v[2] - from[2]) * t];
    }
    const [x, y, z] = project(v, view);
    const seen = z > 0 || x * x + y * y > 1;
    if (seen) d += `${pen ? "L" : "M"}${x.toFixed(4)} ${(-y).toFixed(4)}`;
    pen = seen;
  }
  return d;
}

/** Routes as the places they join, by number. Those to nowhere are left out. */
export const pairs = (places: readonly GlobePlace[], routes: readonly GlobeRoute[]): (readonly [number, number])[] => {
  const of = (id: string): number => places.findIndex((place) => place.id === id);
  return routes.map(({ from, to }) => [of(from), of(to)] as const).filter(([a, b]) => a >= 0 && b >= 0 && a !== b);
};
