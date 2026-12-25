import { project, toVec, type Axes, type Vec } from "./sphere";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** [lng, lat] in degrees. */
export type Ring = readonly (readonly [number, number])[];

/** Reads the rings of world.ts: numbers in five bits at a time, each point as its step from the one before. */
export function unpack(packed: string, perDegree: number): Ring[] {
  let at = 0;
  const next = (): number => {
    let n = 0;
    for (let shift = 0; ; shift += 5) {
      const bits = LETTERS.indexOf(packed[at++]);
      n |= (bits & 31) << shift;
      if (!(bits & 32)) return n;
    }
  };
  const step = (): number => {
    const n = next();
    return n & 1 ? -(n + 1) / 2 : n / 2;
  };
  const rings: Ring[] = [];
  let x = 0;
  let y = 0;
  while (at < packed.length) {
    const ring: [number, number][] = [];
    for (let left = step(); left > 0; left--) {
      x += step();
      y += step();
      ring.push([x / perDegree, y / perDegree]);
    }
    rings.push(ring);
  }
  return rings;
}

export const toVecs = (rings: readonly Ring[]): Vec[][] =>
  rings.map((ring) => ring.map(([lng, lat]) => toVec(lat, lng)));

/**
 * Rings as they're seen, as one SVG path in radii. What lies behind the world is drawn along its edge. Points closer
 * than `detail` to the last are left out.
 */
export function ringPath(rings: readonly (readonly Vec[])[], view: Axes, detail: number): string {
  let d = "";
  for (const ring of rings) {
    let part = "";
    let count = 0;
    let front = false;
    let px = 9;
    let py = 9;
    for (const v of ring) {
      let [x, y] = project(v, view);
      const z = project(v, view)[2];
      if (z >= 0) front = true;
      else {
        const far = Math.hypot(x, y) || 1;
        x /= far;
        y /= far;
      }
      if (Math.hypot(x - px, y - py) < detail) continue;
      part += `${count++ ? "L" : "M"}${short(x)} ${short(-y)}`;
      px = x;
      py = y;
    }
    if (front && count > 2) d += `${part}Z`;
  }
  return d;
}
const short = (n: number): string => String(Math.round(n * 1000) / 1000);

/** The dark side as it's seen: half the edge of the world, and the line of dusk back. Empty when it's all day. */
export function nightPath(sun: Vec, view: Axes): string {
  const [x, y, z] = project(sun, view);
  const across = Math.hypot(x, y);
  if (across < 1e-3) return z > 0 ? "" : "M-1 0A1 1 0 1 1 1 0A1 1 0 1 1 -1 0Z";
  // One end of the line of dusk, a quarter turn from the sun on the edge of the world; the other is across from it.
  const [ax, ay] = [-y / across, x / across];
  // And the middle of the part of that line that's on this side.
  const side = z >= 0 ? -1 : 1;
  const [bx, by] = [(side * x * Math.abs(z)) / across, (side * y * Math.abs(z)) / across];
  let d = "";
  for (let i = 0; i < 48; i++) {
    const t = (i / 24) * Math.PI;
    // Half round along the edge, on the side away from the sun, and back along the line.
    const [u, v] = i < 24 ? [-x / across, -y / across] : [-bx, -by];
    const [c, s] = [Math.cos(t), Math.sin(t)];
    d += `${i ? "L" : "M"}${short(ax * c + u * s)} ${short(-(ay * c + v * s))}`;
  }
  return `${d}Z`;
}
