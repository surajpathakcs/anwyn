import { TAU } from "../internal/math";
import { fillNormals, type Surface } from "./surface";
import { cross, norm, type V3 } from "./vector";

// The head nods toward the viewer and leans left; the stem leaves its base on that line
// and curves down to the right.
export const NOD = 0.38;
export const LEAN = -0.22;
export const SLUMP = 0.55; // how much further the head hangs once withered

/** The stem's centre line; as it wilts (0 → 1) it bends at the neck under the drooping head. */
export function curve(wilt: number) {
  const nod = NOD + SLUMP * wilt;
  const d0: V3 = [-Math.sin(LEAN), Math.cos(LEAN) * Math.sin(nod), -Math.cos(LEAN) * Math.cos(nod)];
  const p1: V3 = [d0[0] * 1.1, d0[1] * 1.1, d0[2] * 1.1];
  const p2: V3 = [0.6 - 0.2 * wilt, 0.35 + 0.25 * wilt, -3.8 + 0.1 * wilt];
  return {
    along: (f: number): V3 => [0, 1, 2].map((i) => 2 * (1 - f) * f * p1[i] + f * f * p2[i]) as V3,
    tangent: (f: number): V3 => norm([0, 1, 2].map((i) => 2 * (1 - f) * p1[i] + 2 * f * (p2[i] - p1[i])) as V3),
  };
}
export type Curve = ReturnType<typeof curve>;

export const NS = 170;
export const NA = 16;

/** Fills the stem, which thins and wrinkles a little as it dries. */
export function stem(s: Surface, line: Curve, wilt: number) {
  const dry = s.dry;
  if (!dry) return;
  for (let i = 0; i < NS; i++) {
    const f = i / (NS - 1);
    const c = line.along(f);
    const t = line.tangent(f);
    const n1 = norm(cross(t, [1, 0, 0]));
    const n2 = cross(t, n1);
    const r = 0.045 * (1 + 0.25 * f) * (1 - wilt * (0.2 + 0.1 * Math.sin(f * 40)));
    for (let a = 0; a < NA; a++) {
      const ang = (a / NA) * TAU;
      const k = i * NA + a;
      s.nx[k] = n1[0] * Math.cos(ang) + n2[0] * Math.sin(ang);
      s.ny[k] = n1[1] * Math.cos(ang) + n2[1] * Math.sin(ang);
      s.nz[k] = n1[2] * Math.cos(ang) + n2[2] * Math.sin(ang);
      s.x[k] = c[0] + s.nx[k] * r;
      s.y[k] = c[1] + s.ny[k] * r;
      s.z[k] = c[2] + s.nz[k] * r;
      dry[k] = 0.25 + 0.55 * (1 - f); // from the top down
    }
  }
}

export const NU = 56;
export const NV = 34;
export const LEAVES: readonly {
  readonly f: number;
  readonly dir: Readonly<V3>;
  readonly length: number;
  readonly width: number;
}[] = [
  { f: 0.58, dir: [-0.9, -0.2, 0.45], length: 1, width: 0.36 },
  { f: 0.8, dir: [0.9, -0.2, 0.35], length: 0.85, width: 0.3 },
];

/** Fills a leaf off the stem, folded along its midrib. Wilting, it hangs, curls in and crinkles. */
export function leaf(s: Surface, line: Curve, spec: (typeof LEAVES)[number], wilt: number) {
  const dry = s.dry;
  if (!dry) return;
  const b = line.along(spec.f);
  const d = norm([spec.dir[0], spec.dir[1], spec.dir[2] - 0.9 * wilt]);
  const side = norm(cross([0, -0.8, 0.6], d)); // the blade faces the viewer
  const up = norm(cross(d, side));
  const width = spec.width * (1 - 0.3 * wilt);
  for (let i = 0; i < NU; i++) {
    const u = 0.03 + (0.97 * i) / (NU - 1);
    const w = width * Math.sin(Math.PI * u ** 0.7);
    for (let j = 0; j < NV; j++) {
      const v = (j / (NV - 1)) * 2 - 1;
      const fold = (0.3 + 1.1 * wilt) * w * v * v + wilt * 0.04 * Math.sin(u * 23 + v * 7);
      const droop = (0.3 + 0.7 * wilt) * spec.length * u * u;
      const k = i * NV + j;
      s.x[k] = b[0] + d[0] * u * spec.length + side[0] * v * w + up[0] * fold;
      s.y[k] = b[1] + d[1] * u * spec.length + side[1] * v * w + up[1] * fold;
      s.z[k] = b[2] + d[2] * u * spec.length + side[2] * v * w + up[2] * fold - droop;
      s.ao[k] = 0.75 + 0.25 * Math.abs(v);
      dry[k] = 0.5 * Math.abs(v) + 0.5 * u; // from the edges and tip in
    }
  }
  fillNormals(s, NU, NV);
}
