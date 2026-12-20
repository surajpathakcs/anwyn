'use client';

import { type CSSProperties, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';

/*
 * A rose drawn from one equation, shown as a grid of small squares.
 *
 * The petals are the well-known parametric rose: a spiral of 3.6 petals per turn,
 * each opening wider the further out it sits. Every frame the surface is lit,
 * depth-sorted into the grid and coloured through a gradient; the deepest shadows are
 * left empty. It grows in and blooms from a bud when it comes into view, turns slowly
 * and leans toward the pointer; squares near the pointer blow off like dust and drift
 * back. Dragging turns it like a 3D model. A click withers it: it dries from the edges
 * in, the petal rims curl, the head hangs, and the petals let go one by one, fluttering
 * down and crumbling as they fall; the stem bends and the leaves hang and curl. Then a
 * new bud rises and blooms.
 */

const COLS = 108;
const ROWS = 144;
const UNIT = 3.36 / COLS; // model units per cell; the view is 3.36 units across
const VIEW_LEFT = (-COLS * UNIT) / 2;
const VIEW_TOP = 1.55;
const REACH = 56; // pointer radius, in CSS px
const RIM = 0.08; // depth step that counts as a petal's edge
const TAU = Math.PI * 2;
const FADE = 'linear-gradient(to bottom, black 78%, transparent)'; // the stem trails off
const WIND: [number, number] = [0.8, -0.6]; // the way dust blows off it

// Shadow → highlight. Cool, deep shadows against warm, saturated light: the aurora is pale,
// soft and peach, so the rose is dark where it's dark, fully saturated, and its shadows sit
// opposite the aurora's hue. On paper it stops at orange, since cream would vanish there.
const PALETTES = {
  light: ['#24177A', '#3B32E8', '#6A35EE', '#B530C2', '#E8327E', '#FF3F5A', '#FF6A3A', '#FF8F3A'],
  dark: ['#1A1466', '#3B32E8', '#7B3BF2', '#C63FC8', '#F43F8E', '#FF4D5E', '#FF7A3D', '#FFAE5C', '#FFE0B0'],
};
// What it dries to as it withers: deep burgundy into rust, dark enough to hold on paper.
const DRIED = ['#24100F', '#3E1A1C', '#5C2427', '#7A3330', '#94463A', '#A85E48', '#B8775A', '#C48F6E'];
const SHADES = 64; // per gradient; a cell's key is its shade, plus SHADES once it has dried
const lut = (stops: string[]) =>
  Array.from({ length: SHADES }, (_, i) => {
    const at = (i / (SHADES - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(at));
    const f = at - k;
    const rgb = (h: string) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16));
    const a = rgb(stops[k]);
    const b = rgb(stops[k + 1]);
    return `rgb(${a.map((x, j) => Math.round(x + (b[j] - x) * f)).join(',')})`;
  });
const LUTS = { light: lut(PALETTES.light), dark: lut(PALETTES.dark), dried: lut(DRIED) };

type V3 = [number, number, number];
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Lit from the upper left, in front.
const LIGHT = norm([-0.45, 0.6, 0.66]);
const GLINT = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

type Surface = {
  n: number;
  albedo: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  ao: Float32Array;
  petal?: Int16Array; // which petal each point belongs to, on the head
  dry?: Float32Array; // how early each point dries as it withers, 0 → 1 (edges and tips first)
};

function surface(n: number, albedo: number): Surface {
  const f = () => new Float32Array(n);
  return { n, albedo, x: f(), y: f(), z: f(), nx: f(), ny: f(), nz: f(), ao: new Float32Array(n).fill(1) };
}

/** Normals for a rows × cols grid of points, from the neighbours on each side. */
function fillNormals(s: Surface, rows: number, cols: number) {
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const row = j * cols;
      const a = row + Math.min(i + 1, cols - 1);
      const b = row + Math.max(i - 1, 0);
      const c = Math.min(j + 1, rows - 1) * cols + i;
      const d = Math.max(j - 1, 0) * cols + i;
      const ux = s.x[a] - s.x[b];
      const uy = s.y[a] - s.y[b];
      const uz = s.z[a] - s.z[b];
      const vx = s.x[c] - s.x[d];
      const vy = s.y[c] - s.y[d];
      const vz = s.z[c] - s.z[d];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      s.nx[row + i] = nx / len;
      s.ny[row + i] = ny / len;
      s.nz[row + i] = nz / len;
    }
  }
}

const NX = 36; // across each petal, base → rim
const NT = 1900; // along the spiral, outer petals → heart
const SPIRAL_FROM = -1.15 * Math.PI;
const SPIRAL_TO = 15 * Math.PI;
// Petals are numbered from the outside in; one petal spans 1/3.6 of a turn.
const FIRST_PETAL = Math.floor((3.6 * SPIRAL_FROM) / TAU);
const PETALS = Math.floor((3.6 * SPIRAL_TO) / TAU) - FIRST_PETAL + 1;

/**
 * The head. `shape(open, size, wilt)` re-poses it: open 0 is a closed bud, 1 the full rose;
 * as it wilts the petal rims roll back and the petals crinkle.
 */
function petals() {
  const s = surface(NX * NT, 1);
  s.petal = new Int16Array(NX * NT);
  s.dry = new Float32Array(NX * NT);
  const cos = new Float32Array(NT);
  const sin = new Float32Array(NT);
  const spread = new Float32Array(NT);
  const cup = new Float32Array(NT);
  const bend = new Float32Array(NX);
  for (let i = 0; i < NX; i++) {
    const x = i / (NX - 1);
    bend[i] = 2 * (x * x - x) ** 2;
  }
  for (let j = 0; j < NT; j++) {
    const t = SPIRAL_FROM + ((SPIRAL_TO - SPIRAL_FROM) * j) / (NT - 1);
    cos[j] = Math.cos(t);
    sin[j] = Math.sin(t);
    spread[j] = Math.exp(-t / (8 * Math.PI));
    const m = (((3.6 * t) % TAU) + TAU) % TAU;
    cup[j] = 1 - (1 - m / Math.PI) ** 4 / 2;
    const heart = 0.82 + 0.18 * (1 - j / (NT - 1)); // the inner petals sit a little in shadow
    for (let i = 0; i < NX; i++) {
      const base = Math.min(1, i / (NX - 1) / 0.75);
      s.ao[j * NX + i] = (0.5 + 0.5 * base * base * (3 - 2 * base)) * heart;
      s.petal[j * NX + i] = Math.floor((3.6 * t) / TAU) - FIRST_PETAL;
      // Rims dry before bases, outer petals before the heart.
      s.dry[j * NX + i] = 0.65 * (i / (NX - 1)) + 0.35 * (1 - s.petal[j * NX + i] / (PETALS - 1));
    }
  }
  const shape = (open: number, size: number, wilt: number) => {
    for (let j = 0; j < NT; j++) {
      const p = (Math.PI / 2) * spread[j] * open;
      let sp = Math.sin(p);
      let cp = Math.cos(p);
      const u = cup[j] * size;
      for (let i = 0; i < NX; i++) {
        const x = i / (NX - 1);
        if (wilt > 0.001) {
          const q = p * (1 + 0.7 * wilt * x * x);
          sp = Math.sin(q);
          cp = Math.cos(q);
        }
        const y = bend[i] * sp;
        const r = u * (x * sp + y * cp) + (wilt > 0.001 ? wilt * 0.025 * size * Math.sin(x * 23 + j * 0.37) : 0);
        const k = j * NX + i;
        s.x[k] = r * cos[j];
        s.y[k] = r * sin[j];
        s.z[k] = u * (x * cp - y * sp);
      }
    }
    fillNormals(s, NT, NX);
  };
  return { s, shape };
}

// The head nods toward the viewer and leans left; the stem leaves its base on that line
// and curves down to the right.
const NOD = 0.38;
const LEAN = -0.22;
const SLUMP = 0.55; // how much further the head hangs once withered

/** The stem's centre line; as it wilts (0 → 1) it bends at the neck under the drooping head. */
function curve(wilt: number) {
  const nod = NOD + SLUMP * wilt;
  const d0: V3 = [-Math.sin(LEAN), Math.cos(LEAN) * Math.sin(nod), -Math.cos(LEAN) * Math.cos(nod)];
  const p1: V3 = [d0[0] * 1.1, d0[1] * 1.1, d0[2] * 1.1];
  const p2: V3 = [0.6 - 0.2 * wilt, 0.35 + 0.25 * wilt, -3.8 + 0.1 * wilt];
  return {
    along: (f: number): V3 => [0, 1, 2].map((i) => 2 * (1 - f) * f * p1[i] + f * f * p2[i]) as V3,
    tangent: (f: number): V3 => norm([0, 1, 2].map((i) => 2 * (1 - f) * p1[i] + 2 * f * (p2[i] - p1[i])) as V3),
  };
}
type Curve = ReturnType<typeof curve>;

const NS = 170;
const NA = 16;

/** Fills the stem, which thins and wrinkles a little as it dries. */
function stem(s: Surface, line: Curve, wilt: number) {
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
      s.dry![k] = 0.25 + 0.55 * (1 - f); // from the top down
    }
  }
}

const NU = 56;
const NV = 34;
const LEAVES: { f: number; dir: V3; length: number; width: number }[] = [
  { f: 0.58, dir: [-0.9, -0.2, 0.45], length: 1, width: 0.36 },
  { f: 0.8, dir: [0.9, -0.2, 0.35], length: 0.85, width: 0.3 },
];

/** Fills a leaf off the stem, folded along its midrib. Wilting, it hangs, curls in and crinkles. */
function leaf(s: Surface, line: Curve, spec: (typeof LEAVES)[number], wilt: number) {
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
      s.dry![k] = 0.5 * Math.abs(v) + 0.5 * u; // from the edges and tip in
    }
  }
  fillNormals(s, NU, NV);
}

type M3 = number[];
const mul = (a: M3, b: M3): M3 =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => {
    const r = k - (k % 3);
    const c = k % 3;
    return a[r] * b[c] + a[r + 1] * b[3 + c] + a[r + 2] * b[6 + c];
  });
const rotX = (a: number) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const rotY = (a: number) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const rotZ = (a: number) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
/** Rows: screen right, screen up, toward the viewer. */
const camera = (yaw: number, pitch: number) =>
  mul([1, 0, 0, 0, Math.sin(pitch), Math.cos(pitch), 0, -Math.cos(pitch), Math.sin(pitch)], rotZ(yaw));

// Which surface won each cell (0 is the head), on the head which petal, and how early it dries.
// One per rose, so several on a page don't draw into each other's.
type Grid = { owner: Uint8Array; petalAt: Int16Array; dryAt: Float32Array };
const grid = (): Grid => ({
  owner: new Uint8Array(COLS * ROWS),
  petalAt: new Int16Array(COLS * ROWS),
  dryAt: new Float32Array(COLS * ROWS),
});

/** Projects a surface into the grid, keeping the nearest point in each cell and its light. */
function splat(s: Surface, id: number, m: M3, depth: Float32Array, light: Float32Array, { owner, petalAt, dryAt }: Grid, gone?: Uint8Array) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const { x: X, y: Y, z: Z, nx: NXs, ny: NYs, nz: NZs, ao, albedo, petal, dry } = s;
  for (let k = 0; k < s.n; k++) {
    if (petal && gone && gone[petal[k]]) continue;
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

function scene() {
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

type Scene = ReturnType<typeof scene>;

/**
 * How it stands: how far the head has opened, its size, how far it nods, how lit it is and
 * its turn; how wilted the petals (curl) and the stem and leaves (wilt) are, and how dried
 * the head is (all 0 → 1).
 */
type Pose = { open: number; size: number; nod: number; dim: number; spin: number; curl: number; wilt: number; brown: number };

/** Poses the rose and draws it into the grid, leaving out petals that have fallen. */
function render(rose: Scene, g: Grid, depth: Float32Array, light: Float32Array, pose: Pose, yaw: number, pitch: number, gone: Uint8Array) {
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

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const BLOOM = 4.8; // seconds from bud to full rose
const WITHER = 3.2; // seconds from a click until the last petal has gone
const REGROW = 1.4; // seconds for a new bud to rise and the leaves to recover
const DROP = 3; // seconds a fallen petal takes to reach the ground and fade
const PIECES = 12000; // most squares that can be falling at once

/**
 * A rose drawn from one equation, as a grid of small squares. It blooms from a bud when it comes
 * into view, turns slowly and leans toward the pointer; squares near the pointer blow off like
 * dust. Drag it to turn it; click it and it withers, drops its petals and grows back.
 *
 * Decorative: hidden from screen readers. Sized by its container: it fills the width it's given,
 * at a 3 : 4 aspect ratio unless you set a height.
 */
export interface RoseProps {
  /** Which palette to draw with. "auto" follows the visitor's system setting. Pass your own site theme here if it has a toggle. Default "auto". */
  theme?: 'light' | 'dark' | 'auto';
  /**
   * What a swipe on the rose does on touch screens. "scroll": an up or down swipe scrolls the page and a
   * sideways one turns the rose. "turn": every swipe turns the rose, and the page doesn't scroll from it.
   * Default "scroll".
   */
  touch?: 'scroll' | 'turn';
  /** Its colours, from shadow to highlight, as #rrggbb. Used in both themes. Defaults to indigo through magenta to orange, with a cream highlight in dark mode. */
  palette?: readonly string[];
  className?: string;
  style?: CSSProperties;
}

const DARK = '(prefers-color-scheme: dark)';
const watchScheme = (onChange: () => void) => {
  const query = window.matchMedia(DARK);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const prefersDark = () => window.matchMedia(DARK).matches;

export function Rose({ theme = 'auto', touch = 'scroll', palette, className, style }: RoseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Light on the server, then the visitor's own setting once it's in the browser.
  const systemDark = useSyncExternalStore(watchScheme, prefersDark, () => false);
  const mode = theme === 'auto' ? (systemDark ? 'dark' : 'light') : theme;
  const colours = palette && palette.length >= 2 ? palette.join(',') : '';
  const fresh = useMemo(() => (colours ? lut(colours.split(',')) : LUTS[mode]), [colours, mode]);
  const themeRef = useRef(mode);
  const freshRef = useRef(fresh);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    themeRef.current = mode;
    freshRef.current = fresh;
    redrawRef.current();
  }, [mode, fresh]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    canvas.style.cursor = still ? '' : 'grab';
    const N = COLS * ROWS;
    const g = grid();
    const { owner, petalAt } = g;
    const depth = new Float32Array(N);
    const light = new Float32Array(N);
    const ox = new Float32Array(N);
    const oy = new Float32Array(N);
    const vx = new Float32Array(N);
    const vy = new Float32Array(N);
    const keyOf = new Uint8Array(N);
    const order = new Uint16Array(N);
    const counts = new Uint32Array(SHADES * 2);
    const starts = new Uint32Array(SHADES * 2);
    // Squares arrive from the ground up, a little out of step.
    const born = Float32Array.from({ length: N }, (_, c) => (1 - Math.floor(c / COLS) / ROWS) * 1.1 + Math.random() * 0.4);
    // Per-square chance: whether the pointer moves it, how near it counts as, which way it
    // blows, and how soon it dries.
    const rand = () => Float32Array.from({ length: N }, Math.random);
    const touchy = rand();
    const reach = rand();
    const dries = rand();
    const blowX = new Float32Array(N);
    const blowY = new Float32Array(N);
    for (let c = 0; c < N; c++) {
      const a = Math.random() * TAU;
      blowX[c] = Math.cos(a);
      blowY[c] = Math.sin(a);
    }

    // Squares of fallen petals. Each petal falls as one: from its centre, swinging side to side
    // (sway, swing), flipping over as it goes (flip) and drifting; each square knows where it
    // sat, when the petal fell, its colour, and when and which way it crumbles off.
    const piece = {
      x: new Float32Array(PIECES),
      y: new Float32Array(PIECES),
      cx: new Float32Array(PIECES),
      cy: new Float32Array(PIECES),
      drift: new Float32Array(PIECES),
      sway: new Float32Array(PIECES),
      swing: new Float32Array(PIECES),
      flip: new Float32Array(PIECES),
      phase: new Float32Array(PIECES),
      t: new Float32Array(PIECES),
      key: new Uint8Array(PIECES),
      crumble: new Float32Array(PIECES),
      bx: new Float32Array(PIECES),
      by: new Float32Array(PIECES),
      count: 0,
    };
    const gone = new Uint8Array(PETALS);
    const fallAt = new Float32Array(PETALS).fill(-1);

    let rose: Scene | null = null;
    let cssW = 0;
    let cssH = 0;
    let visible = false;
    let raf = 0;
    let t0 = -1;
    let last = 0;
    let posed = -Infinity;
    // The view: where dragging has turned it, its momentum after a drag, and a small lean toward the pointer.
    let turn = 0.15;
    let tilt = 0.42;
    let turnV = 0;
    let tiltV = 0;
    let leanX = 0;
    let leanY = 0;
    let lastDrag = 0;
    const press = { id: -1, x: 0, y: 0, dragging: false };
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false };

    // Its life: it blooms from `bloomAt`; a click withers it from `witherAt`, then a new bud
    // rises and blooms. `from` is how open it was when it began to wither.
    let bloomAt = 0.9;
    let witherAt = -1;
    let from = { open: 1, size: 0.88 };
    let current: Pose = { open: 0.26, size: 0.6, nod: NOD, dim: 1, spin: 0.4, curl: 0, wilt: 0, brown: 0 };

    const pose = (T: number): Pose => {
      const spin = still ? 0.4 : 0.4 + T * 0.16;
      if (witherAt >= 0 && T - witherAt >= WITHER + REGROW) {
        bloomAt = witherAt + WITHER + REGROW;
        witherAt = -1;
      }
      if (witherAt >= 0) {
        const u = T - witherAt;
        if (u < WITHER) {
          // It dries a little ahead of drooping: the browning runs in from the edges first.
          const w = ease(u / WITHER);
          return {
            open: from.open * (1 + 0.35 * w),
            size: from.size * (1 - 0.2 * w),
            nod: NOD + SLUMP * w,
            dim: 1 - 0.3 * w,
            spin,
            curl: w,
            wilt: w,
            brown: ease(clamp(u / (WITHER * 0.7))),
          };
        }
        // The petals are all gone: a new bud rises from the bare stem as the leaves recover.
        if (gone.some(Boolean)) {
          gone.fill(0);
          fallAt.fill(-1);
        }
        const v = ease((u - WITHER) / REGROW);
        return { open: 0.26, size: lerp(0.12, 0.6, v), nod: NOD + SLUMP * (1 - v), dim: 1, spin, curl: 0, wilt: 1 - v, brown: 0 };
      }
      const b = ease(clamp((T - bloomAt) / BLOOM));
      const breath = still ? 0 : 0.03 * (0.5 - 0.5 * Math.cos(T * 0.7)) * b;
      return { open: (0.26 + 0.74 * b) * (1 - breath), size: 0.6 + 0.28 * Math.sqrt(b), nod: NOD, dim: 1, spin, curl: 0, wilt: 0, brown: 0 };
    };

    const wither = () => {
      const T = (performance.now() - t0) / 1000;
      if (witherAt >= 0 || !rose) return;
      const now = pose(T);
      from = { open: now.open, size: now.size };
      witherAt = T;
      // Once it has begun to dry, the petals let go: outer ones first, the heart last, unevenly.
      for (let p = 0; p < PETALS; p++) fallAt[p] = T + 0.45 + (p / (PETALS - 1)) * 2.1 + Math.random() * 0.5;
    };

    /** Lets petal `p` go: its squares on screen become pieces that fall together, then apart. */
    const loosen = (p: number, T: number, cell: number) => {
      let sx = 0;
      let sy = 0;
      let n = 0;
      for (let c = 0; c < N; c++) {
        if (owner[c] !== 0 || petalAt[c] !== p || !keyOf[c]) continue;
        sx += c % COLS;
        sy += Math.floor(c / COLS);
        n++;
      }
      if (!n || piece.count + n > PIECES) return;
      const cx = (sx / n + 0.5) * cell;
      const cy = (sy / n + 0.5) * cell;
      let spanSq = 1;
      for (let c = 0; c < N; c++) {
        if (owner[c] !== 0 || petalAt[c] !== p || !keyOf[c]) continue;
        const dx = ((c % COLS) + 0.5) * cell - cx;
        const dy = (Math.floor(c / COLS) + 0.5) * cell - cy;
        spanSq = Math.max(spanSq, dx * dx + dy * dy);
      }
      const span = Math.sqrt(spanSq);
      const drift = Math.sign(cx - cssW / 2 || 1) * (4 + Math.random() * 14);
      const sway = 14 + Math.random() * 18;
      const swing = 2.2 + Math.random() * 1.4;
      const flip = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 2.6);
      const phase = Math.random() * TAU;
      for (let c = 0; c < N; c++) {
        if (owner[c] !== 0 || petalAt[c] !== p || !keyOf[c]) continue;
        const i = piece.count++;
        const x = ((c % COLS) + 0.5) * cell;
        const y = (Math.floor(c / COLS) + 0.5) * cell;
        const a = Math.random() * TAU;
        piece.x[i] = x;
        piece.y[i] = y;
        piece.cx[i] = cx;
        piece.cy[i] = cy;
        piece.drift[i] = drift;
        piece.sway[i] = sway;
        piece.swing[i] = swing;
        piece.flip[i] = flip;
        piece.phase[i] = phase;
        piece.t[i] = T;
        piece.key[i] = keyOf[c];
        // The dry rim crumbles first; some of the middle holds together all the way down.
        piece.crumble[i] = 0.35 + (1 - Math.hypot(x - cx, y - cy) / span) * 1.6 + Math.random() * 1.1;
        piece.bx[i] = Math.cos(a);
        piece.by[i] = Math.sin(a);
      }
    };

    const draw = (now: number) => {
      if (!rose || !cssW) return;
      const T = still ? 60 : (now - t0) / 1000;
      const k = Math.min(2.5, ((now - last) / 1000) * 60 || 1);
      last = now;
      const rect = canvas.getBoundingClientRect();
      const mx = pointer.x - rect.left;
      const my = pointer.y - rect.top;
      const near = pointer.active && !still && !press.dragging;

      // The rose leans toward the pointer, wherever it is on the page.
      const tx = near ? clamp((mx / rect.width - 0.5) * 2, -1, 1) : 0;
      const ty = near ? clamp((my / rect.height - 0.5) * 2, -1, 1) : 0;
      leanX += (tx * 0.35 - leanX) * 0.05 * k;
      leanY += (-ty * 0.12 - leanY) * 0.05 * k;
      // After a drag it keeps turning a little, then settles.
      if (press.id < 0 && (turnV || tiltV)) {
        turn += turnV * k;
        tilt = clamp(tilt + tiltV * k, -0.35, 1.35);
        turnV *= 0.94 ** k;
        tiltV *= 0.94 ** k;
        if (Math.abs(turnV) + Math.abs(tiltV) < 1e-4) turnV = tiltV = 0;
      }
      // Geometry at ~30fps; the squares themselves move every frame.
      if (still || now - posed > 32) {
        current = pose(T);
        render(rose, g, depth, light, current, turn + leanX, clamp(tilt + leanY, -0.4, 1.4), gone);
        posed = now;
      }

      pointer.vx *= 0.85;
      pointer.vy *= 0.85;
      const cell = cssW / COLS;
      counts.fill(0);
      // The deepest shadows fall away into the dark; on paper they stay, as the heart of the rose.
      const floor = themeRef.current === 'dark' ? 0.1 : 0.03;
      for (let c = 0; c < N; c++) {
        // Near the pointer some squares blow off like dust; the edge of it is ragged, not a circle.
        if (near && touchy[c] < 0.6) {
          const dx = ((c % COLS) + 0.5) * cell - mx;
          const dy = (Math.floor(c / COLS) + 0.5) * cell - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < REACH * REACH) {
            const d = Math.sqrt(d2) * (0.55 + 0.9 * reach[c]);
            if (d < REACH) {
              const f = (1 - d / REACH) ** 1.5 * 0.55 * k;
              const inv = 1 / (Math.sqrt(d2) || 1);
              vx[c] += (0.55 * WIND[0] + 0.3 * dx * inv + 0.45 * blowX[c] + pointer.vx * 0.03) * f;
              vy[c] += (0.55 * WIND[1] + 0.3 * dy * inv + 0.45 * blowY[c] + pointer.vy * 0.03) * f;
            }
          }
        }
        if (ox[c] || oy[c] || vx[c] || vy[c]) {
          vx[c] = (vx[c] - ox[c] * 0.022 * k) * 0.9;
          vy[c] = (vy[c] - oy[c] * 0.022 * k) * 0.9;
          ox[c] += vx[c] * k;
          oy[c] += vy[c] * k;
          if (Math.abs(ox[c]) + Math.abs(oy[c]) + Math.abs(vx[c]) + Math.abs(vy[c]) < 0.02) {
            ox[c] = oy[c] = vx[c] = vy[c] = 0;
          }
        }
        const l = light[c];
        let key = l < floor ? 0 : Math.min(SHADES - 1, (l * (SHADES - 1)) | 0);
        // Withering dries it from the edges and tips in, along a ragged front.
        const dried = owner[c] === 0 ? current.brown : current.wilt;
        if (key && dried && g.dryAt[c] + 0.35 * (dries[c] - 0.5) > 1.2 - dried * 1.55) key += SHADES;
        keyOf[c] = key;
        if (key) counts[key]++;
      }

      // Petals whose time has come let go.
      for (let p = 0; p < PETALS; p++) {
        if (fallAt[p] < 0 || T < fallAt[p] || gone[p]) continue;
        gone[p] = 1;
        loosen(p, T, cell);
        posed = -Infinity; // redraw the head without it next frame
      }

      // Grouped by colour so fillStyle is set once per shade.
      for (let s = 0, acc = 0; s < SHADES * 2; s++) {
        starts[s] = acc;
        acc += counts[s];
      }
      const fill = starts.slice();
      for (let c = 0; c < N; c++) if (keyOf[c]) order[fill[keyOf[c]]++] = c;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      const size = cell * 0.8;
      const fresh = freshRef.current;
      const colour = (key: number) => (key < SHADES ? fresh[key] : LUTS.dried[key - SHADES]);
      for (let s = 1; s < SHADES * 2; s++) {
        if (!counts[s]) continue;
        ctx.fillStyle = colour(s);
        for (let q = starts[s]; q < starts[s] + counts[s]; q++) {
          const c = order[q];
          const grow = clamp((T - born[c]) / 0.4);
          if (grow <= 0) continue;
          const away = ox[c] || oy[c] ? Math.sqrt(ox[c] * ox[c] + oy[c] * oy[c]) : 0;
          const alpha = grow * (1 - Math.min(1, away / 26) * 0.95);
          if (alpha <= 0.01) continue;
          const sz = size * (0.3 + 0.7 * grow) * (1 - Math.min(0.6, away / 60));
          ctx.globalAlpha = alpha;
          ctx.fillRect(((c % COLS) + 0.5) * cell + ox[c] - sz / 2, (Math.floor(c / COLS) + 0.5) * cell + oy[c] - sz / 2, sz, sz);
        }
      }

      // Fallen petals. Air holds them back, so they soon fall slowly; they swing side to side
      // like a leaf, tilting with the swing, and flip over, going thin when edge-on. Squares
      // crumble off along the way and fall on their own; everything dries and fades.
      let falling = false;
      let style = '';
      for (let i = 0; i < piece.count; i++) {
        const f = T - piece.t[i];
        if (f > DROP) continue;
        falling = true;
        const ph = piece.phase[i];
        const w = piece.swing[i];
        const fall = 85 * (f - 0.4 * (1 - Math.exp(-f / 0.4)));
        const sway = piece.sway[i] * (Math.sin(w * f + ph) - Math.sin(ph));
        const tiltA = 0.45 * (Math.cos(w * f + ph) - Math.cos(ph));
        const turnA = piece.flip[i] * f;
        const edge = Math.cos(turnA);
        const rx = piece.x[i] - piece.cx[i];
        const ry = (piece.y[i] - piece.cy[i]) * edge;
        let x = piece.cx[i] + rx * Math.cos(tiltA) - ry * Math.sin(tiltA) + sway + piece.drift[i] * f;
        let y = piece.cy[i] + rx * Math.sin(tiltA) + ry * Math.cos(tiltA) + fall;
        const loose = f - piece.crumble[i];
        if (loose > 0) {
          x += piece.bx[i] * 22 * loose ** 1.2 + Math.sin(loose * 5 + i) * 4 * loose;
          y += Math.abs(piece.by[i]) * 10 * loose + 45 * loose * loose;
        }
        const shade = Math.max(1, (piece.key[i] % SHADES) - Math.round(f * 8 + (1 - Math.abs(edge)) * 6));
        const dried = piece.key[i] >= SHADES || (i % 7) / 7 < (f / DROP) * 1.6;
        const next = dried ? LUTS.dried[shade] : fresh[shade];
        if (next !== style) ctx.fillStyle = style = next;
        ctx.globalAlpha = 1 - clamp((f - DROP * 0.55) / (DROP * 0.45));
        const sz = size * (1 - (0.3 * f) / DROP) * (loose > 0 ? 0.85 : 1);
        ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      }
      if (!falling) piece.count = 0;
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      if (t0 < 0) t0 = now + 300;
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!visible || !cssW) return;
      rose ??= scene();
      if (still) draw(performance.now());
      else if (!raf) raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    redrawRef.current = () => {
      if (still && visible) draw(performance.now());
    };

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = canvas.clientWidth;
      cssH = canvas.clientHeight;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      if (cssW) start();
      else stop();
      if (still) draw(performance.now());
    });
    resize.observe(canvas);

    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    view.observe(canvas);

    const move = (e: PointerEvent) => {
      if (pointer.active) {
        pointer.vx += (e.clientX - pointer.x) * 0.3;
        pointer.vy += (e.clientY - pointer.y) * 0.3;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const leave = () => {
      pointer.active = false;
    };
    // A finger leaving the screen ends the touch; a mouse stays where it is.
    const release = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') leave();
    };
    // On the rose itself: drag to turn it, click to wither it.
    const down = (e: PointerEvent) => {
      if (still || e.button !== 0) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      Object.assign(press, { id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false });
      turnV = tiltV = 0;
      canvas.style.cursor = 'grabbing';
    };
    const drag = (e: PointerEvent) => {
      if (e.pointerId !== press.id) return;
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!press.dragging && dx * dx + dy * dy < 36) return;
      press.dragging = true;
      press.x = e.clientX;
      press.y = e.clientY;
      turnV = dx * 0.008;
      tiltV = dy * 0.006;
      turn += turnV;
      tilt = clamp(tilt + tiltV, -0.35, 1.35);
      lastDrag = performance.now();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== press.id) return;
      if (!press.dragging) wither();
      else if (performance.now() - lastDrag > 80) turnV = tiltV = 0; // held still before letting go
      press.id = -1;
      press.dragging = false;
      canvas.style.cursor = 'grab';
    };
    // Also where a touch ends up when the browser takes the swipe to scroll the page.
    const cancel = () => {
      press.id = -1;
      press.dragging = false;
      turnV = tiltV = 0;
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', drag);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', leave);
    window.addEventListener('blur', leave);
    document.documentElement.addEventListener('pointerleave', leave);

    return () => {
      stop();
      redrawRef.current = () => {};
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', drag);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      resize.disconnect();
      view.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', leave);
      window.removeEventListener('blur', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div className={className} style={{ position: 'relative', aspectRatio: `${COLS} / ${ROWS}`, ...style }} aria-hidden>
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'block',
          width: '100%',
          height: '100%',
          // "scroll" leaves vertical swipes to the page; "turn" keeps every swipe on the rose.
          touchAction: touch === 'turn' ? 'none' : 'pan-y',
          maskImage: FADE,
          WebkitMaskImage: FADE,
        }}
      />
    </div>
  );
}
