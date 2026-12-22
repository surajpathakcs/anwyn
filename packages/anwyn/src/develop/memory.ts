// What survives a re-run of the engine (photos added or removed, duration changed), keyed by photo id.
import { LATENT, QUEUED } from "./bodies";
import { limit, writeTransform, type Desk } from "./layout";

export interface Remembered {
  moved: boolean;
  /** Offset of the centre from its home slot, in px. */
  dx: number;
  dy: number;
  rot: number;
  z: number;
  film: number;
  age: number;
}

/** Puts photo i back where it had been moved to. */
export function restorePlace(desk: Desk, i: number, m: Remembered): void {
  if (!m.moved) return;
  const { x, y, rot, z, homeX, homeY, moved } = desk.bodies;
  moved[i] = 1;
  x[i] = homeX[i] + m.dx;
  y[i] = homeY[i] + m.dy;
  rot[i] = m.rot;
  z[i] = m.z;
  desk.top = Math.max(desk.top, m.z);
  desk.buttons[i].style.zIndex = String(m.z);
  limit(desk, i);
  writeTransform(desk, i);
}

/** Replaces `memory` with where every photo is and how far it has developed. */
export function remember(desk: Desk, keys: readonly string[], memory: Map<string, Remembered>): void {
  const { x, y, rot, z, homeX, homeY, moved, film, age } = desk.bodies;
  memory.clear();
  for (let i = 0; i < desk.n; i++) {
    memory.set(keys[i], {
      moved: moved[i] === 1,
      dx: x[i] - homeX[i],
      dy: y[i] - homeY[i],
      rot: rot[i],
      z: z[i],
      film: film[i] === QUEUED ? LATENT : film[i],
      age: age[i],
    });
  }
}
