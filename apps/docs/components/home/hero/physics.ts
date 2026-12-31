/** Boxes that fall, lean on each other and come to rest. Pixels, seconds and radians. */
export interface Body {
  x: number;
  y: number;
  a: number;
  readonly w: number;
  readonly h: number;
  vx: number;
  vy: number;
  va: number;
  /** One over its mass and over its inertia. Both are 0 for what never moves. */
  readonly m: number;
  readonly i: number;
}

export function box(x: number, y: number, w: number, h: number, a = 0, isFixed = false): Body {
  const mass = (w * h) / 10_000;
  const still = isFixed || mass === 0;
  return { x, y, a, w, h, vx: 0, vy: 0, va: 0, m: still ? 0 : 1 / mass, i: still ? 0 : 12 / (mass * (w * w + h * h)) };
}

/** One corner of one box in another. What it was pushed with is kept for the next step, which is what lets a heap rest. */
interface Touch {
  a: Body;
  b: Body;
  nx: number;
  ny: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  bias: number;
  push: number;
  rub: number;
}

const GRAVITY = 2600;
const FRICTION = 0.5;
const ROUNDS = 12;

/** x and y of the four corners, in one list. */
function corners(b: Body): number[] {
  const c = Math.cos(b.a) / 2;
  const s = Math.sin(b.a) / 2;
  const [ux, uy, vx, vy] = [b.w * c, b.w * s, -b.h * s, b.h * c];
  return [
    b.x - ux - vx,
    b.y - uy - vy,
    b.x + ux - vx,
    b.y + uy - vy,
    b.x + ux + vx,
    b.y + uy + vy,
    b.x - ux + vx,
    b.y - uy + vy,
  ];
}

function reach(points: number[], x: number, y: number): [number, number] {
  let least = Infinity;
  let most = -Infinity;
  for (let i = 0; i < 8; i += 2) {
    const at = points[i] * x + points[i + 1] * y;
    if (at < least) least = at;
    if (at > most) most = at;
  }
  return [least, most];
}

function isIn(b: Body, x: number, y: number): boolean {
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  const [dx, dy] = [x - b.x, y - b.y];
  return Math.abs(dx * c + dy * s) <= b.w / 2 + 0.5 && Math.abs(dy * c - dx * s) <= b.h / 2 + 0.5;
}

const heavy = (t: Touch, x: number, y: number): number => {
  const ra = t.ax * y - t.ay * x;
  const rb = t.bx * y - t.by * x;
  return t.a.m + t.b.m + ra * ra * t.a.i + rb * rb * t.b.i;
};
const speed = ({ a, b, ax, ay, bx, by }: Touch, x: number, y: number): number =>
  (b.vx - b.va * by - a.vx + a.va * ay) * x + (b.vy + b.va * bx - a.vy - a.va * ax) * y;
function shove({ a, b, ax, ay, bx, by }: Touch, x: number, y: number): void {
  a.vx -= x * a.m;
  a.vy -= y * a.m;
  a.va -= (ax * y - ay * x) * a.i;
  b.vx += x * b.m;
  b.vy += y * b.m;
  b.va += (bx * y - by * x) * b.i;
}

/** A heap of them, moved a step at a time. */
export function heap(): (bodies: readonly Body[], dt: number) => void {
  let before = new Map<string, Touch>();
  const names = new WeakMap<Body, number>();
  let count = 0;
  const nameOf = (b: Body): number => {
    const known = names.get(b) ?? ++count;
    names.set(b, known);
    return known;
  };

  const meet = (a: Body, b: Body, dt: number, found: Map<string, Touch>): void => {
    const far = (Math.hypot(a.w, a.h) + Math.hypot(b.w, b.h)) / 2;
    if (Math.abs(a.x - b.x) > far || Math.abs(a.y - b.y) > far) return;
    const [ca, cb] = [corners(a), corners(b)];
    let deep = Infinity;
    let nx = 0;
    let ny = 0;
    for (const angle of [a.a, a.a + Math.PI / 2, b.a, b.a + Math.PI / 2]) {
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      const [a0, a1] = reach(ca, x, y);
      const [b0, b1] = reach(cb, x, y);
      const over = Math.min(a1 - b0, b1 - a0);
      if (over <= 0) return;
      // The first axis is kept unless another is clearly better, so two that lie flat don't change their minds.
      if (over < deep * 0.95 - 0.05) {
        deep = over;
        const way = (b.x - a.x) * x + (b.y - a.y) * y < 0 ? -1 : 1;
        nx = x * way;
        ny = y * way;
      }
    }
    const face = reach(ca, nx, ny)[1];
    const back = reach(cb, nx, ny)[0];
    const pair = `${String(nameOf(a))} ${String(nameOf(b))}`;
    const add = (x: number, y: number, depth: number, id: string): void => {
      const was = before.get(id);
      const touch: Touch = {
        a,
        b,
        nx,
        ny,
        ax: x - a.x,
        ay: y - a.y,
        bx: x - b.x,
        by: y - b.y,
        bias: 0,
        push: was?.push ?? 0,
        rub: was?.rub ?? 0,
      };
      const into = speed(touch, nx, ny);
      touch.bias = Math.min(400, (0.15 / dt) * Math.max(0, depth - 0.8)) + (into < -300 ? -0.22 * into : 0);
      found.set(id, touch);
    };
    for (let i = 0; i < 8; i += 2) {
      if (isIn(a, cb[i], cb[i + 1]))
        add(cb[i], cb[i + 1], face - (cb[i] * nx + cb[i + 1] * ny), `${pair} b${String(i)}`);
      if (isIn(b, ca[i], ca[i + 1])) add(ca[i], ca[i + 1], ca[i] * nx + ca[i + 1] * ny - back, `${pair} a${String(i)}`);
    }
  };

  return (bodies, dt) => {
    for (const b of bodies) {
      if (b.m === 0) continue;
      b.vy += GRAVITY * dt;
      // Heavier at the foot, so it would sooner lie the right way up.
      b.va -= Math.sin(b.a) * 9 * dt;
    }
    const found = new Map<string, Touch>();
    bodies.forEach((a, i) => {
      for (let j = i + 1; j < bodies.length; j++) if (a.m + bodies[j].m > 0) meet(a, bodies[j], dt, found);
    });
    const touches = [...found.values()];
    for (const t of touches) shove(t, t.push * t.nx - t.rub * t.ny, t.push * t.ny + t.rub * t.nx);
    for (let round = 0; round < ROUNDS; round++) {
      for (const t of touches) {
        const { nx, ny } = t;
        const push = Math.max(0, t.push + (t.bias - speed(t, nx, ny)) / heavy(t, nx, ny));
        shove(t, (push - t.push) * nx, (push - t.push) * ny);
        t.push = push;
        const most = FRICTION * push;
        const rub = Math.max(-most, Math.min(most, t.rub - speed(t, -ny, nx) / heavy(t, -ny, nx)));
        shove(t, -(rub - t.rub) * ny, (rub - t.rub) * nx);
        t.rub = rub;
      }
    }
    before = found;
    for (const b of bodies) {
      if (b.m === 0) continue;
      b.va *= 0.985;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.va * dt;
    }
  };
}
