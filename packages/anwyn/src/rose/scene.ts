import { petals } from "./petals";
import { COLS, ROWS, splat, type Grid } from "./raster";
import { curve, LEAN, leaf, LEAVES, NA, NS, NU, NV, stem } from "./stem";
import { surface } from "./surface";
import { camera, mul, rotX, rotY, rotZ } from "./vector";

const RIM = 0.08; // depth step that counts as a petal's edge

export function scene() {
  const body = [surface(NS * NA, 0.45), ...LEAVES.map(() => surface(NU * NV, 0.48))];
  for (const b of body) b.dry = new Float32Array(b.n);
  let posedWilt = -1;
  /** Re-poses the stem and leaves for a wilt from 0 (fresh) to 1 (withered). */
  const wilt = (w: number) => {
    if (Math.abs(w - posedWilt) < 1e-3) return;
    posedWilt = w;
    const line = curve(w);
    stem(body[0], line, w);
    LEAVES.forEach((spec, i) => leaf(body[i + 1], line, spec, w));
  };
  wilt(0);
  return { head: petals(), body, wilt };
}

export type Scene = ReturnType<typeof scene>;

/**
 * How it stands: how far the head has opened, its size, how far it nods, how lit it is and
 * its turn; how wilted the petals (curl) and the stem and leaves (wilt) are, and how dried
 * the head is (all 0 → 1).
 */
export interface Pose {
  open: number;
  size: number;
  nod: number;
  dim: number;
  spin: number;
  curl: number;
  wilt: number;
  brown: number;
}

/** Poses the rose and draws it into the grid, leaving out petals that have fallen. */
export function render(
  rose: Scene,
  g: Grid,
  depth: Float32Array,
  light: Float32Array,
  pose: Pose,
  yaw: number,
  pitch: number,
  gone: Uint8Array,
) {
  rose.head.shape(pose.open, pose.size, pose.curl);
  rose.wilt(pose.wilt);
  depth.fill(-Infinity);
  light.fill(0);
  const cam = camera(yaw, pitch);
  splat(rose.head.s, 0, mul(cam, mul(rotX(pose.nod), mul(rotY(LEAN), rotZ(pose.spin)))), depth, light, g, gone);
  rose.body.forEach((s, i) => splat(s, i + 1, cam, depth, light, g));
  // Whatever sits just behind a nearer rim goes dark, so each petal reads against the one behind it.
  for (let c = 0; c < COLS * ROWS; c++) {
    if (!light[c] || g.owner[c]) continue;
    light[c] *= pose.dim;
    const d = depth[c] + RIM;
    const x = c % COLS;
    if (
      (x < COLS - 1 && depth[c + 1] > d) ||
      (x > 0 && depth[c - 1] > d) ||
      (c + COLS < COLS * ROWS && depth[c + COLS] > d) ||
      (c >= COLS && depth[c - COLS] > d)
    ) {
      light[c] *= 0.4;
    }
  }
}
