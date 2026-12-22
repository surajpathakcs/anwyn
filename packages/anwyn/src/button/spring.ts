// A damped spring in two dimensions. Pure: no DOM.

export interface Spring {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const STIFFNESS = 190;
const DAMPING = 15;

export const atRest = (): Spring => ({ x: 0, y: 0, vx: 0, vy: 0 });

/** Moves `s` toward the target for `dt` seconds. Returns false once it has settled there. */
export function pull(s: Spring, toX: number, toY: number, dt: number): boolean {
  // Two short steps are steadier than one long one when frames are slow.
  const h = dt / 2;
  for (let i = 0; i < 2; i++) {
    s.vx += (STIFFNESS * (toX - s.x) - DAMPING * s.vx) * h;
    s.vy += (STIFFNESS * (toY - s.y) - DAMPING * s.vy) * h;
    s.x += s.vx * h;
    s.y += s.vy * h;
  }
  if (Math.hypot(toX - s.x, toY - s.y) > 0.05 || Math.hypot(s.vx, s.vy) > 1) return true;
  Object.assign(s, { x: toX, y: toY, vx: 0, vy: 0 });
  return false;
}

/** How far to lean for a mouse at (dx, dy) from the centre of a box: nowhere, once it's out of reach of the edge. */
export function lean(
  dx: number,
  dy: number,
  box: { width: number; height: number },
  strength: number,
  reach: number,
): { x: number; y: number } {
  const near = Math.abs(dx) <= box.width / 2 + reach && Math.abs(dy) <= box.height / 2 + reach;
  return near ? { x: dx * strength, y: dy * strength } : { x: 0, y: 0 };
}
