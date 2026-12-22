import type { Surface } from "./surface";
import { GLINT, LIGHT, type M3 } from "./vector";

// The grid of squares the surfaces are projected into.
export const COLS = 108;
export const ROWS = 144;
export const UNIT = 3.36 / COLS; // model units per cell; the view is 3.36 units across
const VIEW_LEFT = (-COLS * UNIT) / 2;
const VIEW_TOP = 1.55;

// Which surface won each cell (0 is the head), on the head which petal, and how early it dries.
// One per rose, so several on a page don't draw into each other's.
export interface Grid {
  owner: Uint8Array;
  petalAt: Int16Array;
  dryAt: Float32Array;
}
export const grid = (): Grid => ({
  owner: new Uint8Array(COLS * ROWS),
  petalAt: new Int16Array(COLS * ROWS),
  dryAt: new Float32Array(COLS * ROWS),
});

/** Projects a surface into the grid, keeping the nearest point in each cell and its light. */
export function splat(
  s: Surface,
  id: number,
  m: M3,
  depth: Float32Array,
  light: Float32Array,
  { owner, petalAt, dryAt }: Grid,
  gone?: Uint8Array,
) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const { x: X, y: Y, z: Z, nx: NXs, ny: NYs, nz: NZs, ao, albedo, petal, dry } = s;
  for (let k = 0; k < s.n; k++) {
    if (petal && gone?.[petal[k]]) continue;
    const x = X[k];
    const y = Y[k];
    const z = Z[k];
    const gx = (a * x + b * y + c * z - VIEW_LEFT) / UNIT;
    const gy = (VIEW_TOP - (d * x + e * y + f * z)) / UNIT;
    if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) continue;
    const cell = (gy | 0) * COLS + (gx | 0);
    const near = g * x + h * y + i * z;
    if (near <= depth[cell]) continue;
    let nx = a * NXs[k] + b * NYs[k] + c * NZs[k];
    let ny = d * NXs[k] + e * NYs[k] + f * NZs[k];
    let nz = g * NXs[k] + h * NYs[k] + i * NZs[k];
    if (nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const diffuse = Math.max(0, (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] + 0.3) / 1.3);
    let glint = Math.max(0, nx * GLINT[0] + ny * GLINT[1] + nz * GLINT[2]);
    glint *= glint;
    glint *= glint;
    glint *= glint;
    glint *= glint;
    depth[cell] = near;
    owner[cell] = id;
    petalAt[cell] = petal ? petal[k] : -1;
    dryAt[cell] = dry ? dry[k] : 0.5;
    light[cell] = ((0.2 + 0.8 * diffuse) * ao[k] * albedo + glint * 0.22) * 0.94;
  }
}
