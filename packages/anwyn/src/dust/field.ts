/**
 * The particle field behind Dust: grid maths, the physics step, scatter and gather, and drawing into an
 * ImageData-shaped buffer. Pure: no React, no document, no window. Everything is allocated once, in createField.
 */

export const MAX_SQUARES = 40_000;
export const SPRING = 50; // 1/s², pull home
export const DAMPING = 6.3; // 1/s, air
export const FREE_DAMPING = 2.2; // 1/s, while drifting after a scatter
export const PUSH = 132; // px/s added per step at the pointer's centre
export const CARRY = 0.25; // share of the pointer's velocity passed on
export const WIND = 46; // px/s of per-particle sideways tumble at full push
export const SETTLE_POS = 0.25; // px: |ox| + |oy| below this...
export const SETTLE_VEL = 6; // px/s: ...and |vx| + |vy| below this snaps home
export const RAMP_TIME = 0.6; // s for the spring to come back after drifting

const clampN = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);

export interface Grid {
  size: number;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
}

/** The square grid for a W × H picture: `cell` grows if there would be more than MAX_SQUARES. */
export function computeGrid(W: number, H: number, cell: number): Grid {
  let size = cell;
  if ((W / size) * (H / size) > MAX_SQUARES) size = Math.ceil(Math.sqrt((W * H) / MAX_SQUARES) * 2) / 2;
  const cols = Math.max(1, Math.floor(W / size));
  const rows = Math.max(1, Math.floor(H / size));
  return { size, cols, rows, cellW: W / cols, cellH: H / rows };
}

/** The pointer over the picture, in picture CSS px. One object per instance, mutated in place. */
export interface PointerState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function createPointer(): PointerState {
  return { active: false, x: 0, y: 0, vx: 0, vy: 0 };
}

/** What the field draws into: the shape of a browser ImageData. */
export interface ImageLike {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface Field {
  n: number;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  /** Device pixels per CSS pixel. */
  dpr: number;
  /** The spill, CSS px. */
  spill: number;
  radius: number;
  /** Scale for scatter distances. */
  scale: number;
  ox: Float32Array;
  oy: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  free: Float32Array;
  ramp: Float32Array;
  rnd: Float32Array;
  wx: Float32Array;
  wy: Float32Array;
  centreX: Float32Array;
  centreY: Float32Array;
  colour: Uint32Array;
  restRect: Int32Array;
  moving: Uint8Array;
  image: ImageLike;
  u32: Uint32Array;
  width: number;
  height: number;
  /** Scratch: one moving particle's rectangle. */
  out: Int32Array;
  /** Dirty bounds, x0 y0 x1 y1 (exclusive end): [0..3] last frame's, [4..7] this frame's. */
  dirty: Int32Array;
  /** The rectangle to upload after a draw: x, y, w, h. */
  region: Int32Array;
}

const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/** One RGBA colour packed the way a Uint32Array view of ImageData expects on this platform. */
export const pack = (r: number, g: number, b: number, a: number): number =>
  littleEndian ? ((a << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;

/**
 * Builds a field for a grid over a W × H picture. `colours` is RGBA bytes, one cell after another;
 * `image` is the canvas-sized buffer (device px) to draw into.
 */
export function createField(
  grid: Grid,
  W: number,
  H: number,
  spill: number,
  dpr: number,
  gap: number,
  colours: Uint8ClampedArray,
  image: ImageLike,
  random: () => number,
): Field {
  const { cols, rows, cellW, cellH } = grid;
  const n = cols * rows;
  const gapD = gap > 0 ? Math.max(1, Math.round(gap * dpr)) : 0;
  const f: Field = {
    n,
    cols,
    rows,
    cellW,
    cellH,
    dpr,
    spill,
    radius: clampN(0.11 * Math.min(W, H), 36, 96),
    scale: clampN(Math.min(W, H) / 440, 0.5, 1.6),
    ox: new Float32Array(n),
    oy: new Float32Array(n),
    vx: new Float32Array(n),
    vy: new Float32Array(n),
    free: new Float32Array(n),
    ramp: new Float32Array(n).fill(1),
    rnd: new Float32Array(n),
    wx: new Float32Array(n),
    wy: new Float32Array(n),
    centreX: new Float32Array(n),
    centreY: new Float32Array(n),
    colour: new Uint32Array(n),
    restRect: new Int32Array(n * 4),
    moving: new Uint8Array(n),
    image,
    u32: new Uint32Array(image.data.buffer, image.data.byteOffset, image.width * image.height),
    width: image.width,
    height: image.height,
    out: new Int32Array(4),
    dirty: new Int32Array(8),
    region: new Int32Array(4),
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      f.rnd[i] = random();
      const a = random() * Math.PI * 2;
      f.wx[i] = Math.cos(a);
      f.wy[i] = Math.sin(a);
      f.centreX[i] = c * cellW + cellW / 2;
      f.centreY[i] = r * cellH + cellH / 2;
      const x0 = Math.round((spill + c * cellW) * dpr);
      const x1 = Math.round((spill + (c + 1) * cellW) * dpr) - gapD;
      const y0 = Math.round((spill + r * cellH) * dpr);
      const y1 = Math.round((spill + (r + 1) * cellH) * dpr) - gapD;
      f.restRect[i * 4] = x0;
      f.restRect[i * 4 + 1] = y0;
      f.restRect[i * 4 + 2] = Math.max(1, x1 - x0);
      f.restRect[i * 4 + 3] = Math.max(1, y1 - y0);
      const o = i * 4;
      f.colour[i] = colours[o + 3] < 16 ? 0 : pack(colours[o], colours[o + 1], colours[o + 2], colours[o + 3]);
    }
  }
  clearDirty(f);
  return f;
}

/** Advances every particle one step. Returns true if anything is still moving. */
export function stepField(f: Field, h: number, p: PointerState): boolean {
  const { n, ox, oy, vx, vy, free, ramp, rnd, wx, wy, moving, centreX, centreY } = f;
  const R = f.radius;
  const R2 = R * R;
  let any = false;
  for (let i = 0; i < n; i++) {
    let x = ox[i];
    let y = oy[i];
    let u = vx[i];
    let v = vy[i];
    if (p.active) {
      const dx = centreX[i] + x - p.x;
      const dy = centreY[i] + y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        const dist = Math.sqrt(d2);
        const d = dist * (0.6 + 0.8 * rnd[i]); // ragged edge, not a circle
        if (d < R) {
          const k = (1 - d / R) ** 1.5;
          const inv = 1 / (dist || 1);
          u += (dx * inv * PUSH + p.vx * CARRY + wx[i] * WIND) * k;
          v += (dy * inv * PUSH + p.vy * CARRY + wy[i] * WIND) * k;
        }
      }
    }
    if (x !== 0 || y !== 0 || u !== 0 || v !== 0) {
      let spring = SPRING;
      let air = DAMPING;
      if (free[i] > 0) {
        free[i] -= h;
        spring = 0;
        air = FREE_DAMPING;
      } else if (ramp[i] < 1) {
        ramp[i] = Math.min(1, ramp[i] + h / RAMP_TIME);
        const t = ramp[i];
        spring = SPRING * t * t * (3 - 2 * t);
        air = FREE_DAMPING + (DAMPING - FREE_DAMPING) * t;
      }
      u += (-spring * x - air * u) * h;
      v += (-spring * y - air * v) * h;
      x += u * h;
      y += v * h;
      if (free[i] <= 0 && Math.abs(x) + Math.abs(y) < SETTLE_POS && Math.abs(u) + Math.abs(v) < SETTLE_VEL) {
        x = y = u = v = 0;
        moving[i] = 0;
      } else {
        moving[i] = 1;
        any = true;
      }
    }
    ox[i] = x;
    oy[i] = y;
    vx[i] = u;
    vy[i] = v;
  }
  const decay = Math.exp(-10 * h);
  p.vx *= decay;
  p.vy *= decay;
  return any;
}

/** Blows every square away from the point (picture CSS px), with a little lift. */
export function scatter(f: Field, px: number, py: number, scale: number, random: () => number): void {
  for (let i = 0; i < f.n; i++) {
    const dx = f.centreX[i] + f.ox[i] - px;
    const dy = f.centreY[i] + f.oy[i] - py;
    const len = Math.hypot(dx, dy) || 1;
    const turn = (random() - 0.5) * 1.2; // radians of jitter
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const ux = (dx / len) * c - (dy / len) * s;
    const uy = (dx / len) * s + (dy / len) * c;
    const r = random();
    const speed = (380 + 900 * r * r) * scale;
    f.vx[i] = ux * speed;
    f.vy[i] = uy * speed - 140 * scale; // a little lift, like blown dust
    f.free[i] = 0.18 + 0.75 * random();
    f.ramp[i] = 0;
    f.moving[i] = 1;
  }
}

/** Puts every square in a loose cloud around its home, to gather in. */
export function gather(f: Field, scale: number, random: () => number): void {
  for (let i = 0; i < f.n; i++) {
    const a = random() * Math.PI * 2;
    const d = (40 + 160 * random()) * scale;
    f.ox[i] = Math.cos(a) * d;
    f.oy[i] = Math.sin(a) * d;
    f.vx[i] = 0;
    f.vy[i] = 0;
    f.free[i] = 0.5 * random();
    f.ramp[i] = 0;
    f.moving[i] = 1;
  }
}

/** Fills a device-pixel rectangle, clipped to the region [rx0, rx1) × [ry0, ry1). */
export function fillRect(
  u32: Uint32Array,
  stride: number,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: number,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number,
): void {
  const xa = x > rx0 ? x : rx0;
  const xb = x + w < rx1 ? x + w : rx1;
  const ya = y > ry0 ? y : ry0;
  const yb = y + h < ry1 ? y + h : ry1;
  if (xa >= xb || ya >= yb) return;
  for (let row = ya; row < yb; row++) u32.fill(colour, row * stride + xa, row * stride + xb);
}

/** A moving particle shrinks as it flies: full size at home, 50% when 90px or more away. */
export function movingRect(i: number, f: Field, out: Int32Array): void {
  const rx = f.restRect[i * 4];
  const ry = f.restRect[i * 4 + 1];
  const rw = f.restRect[i * 4 + 2];
  const rh = f.restRect[i * 4 + 3];
  const away = Math.min(1, Math.hypot(f.ox[i], f.oy[i]) / 90);
  const s = 1 - 0.5 * away;
  const w = Math.max(1, Math.round(rw * s));
  const h = Math.max(1, Math.round(rh * s));
  const cx = rx + rw / 2 + f.ox[i] * f.dpr;
  const cy = ry + rh / 2 + f.oy[i] * f.dpr;
  out[0] = Math.round(cx - w / 2);
  out[1] = Math.round(cy - h / 2);
  out[2] = w;
  out[3] = h;
}

const BIG = 0x3fffffff;

function clearBounds(d: Int32Array, o: number): void {
  d[o] = BIG;
  d[o + 1] = BIG;
  d[o + 2] = -BIG;
  d[o + 3] = -BIG;
}

function addBounds(d: Int32Array, o: number, x: number, y: number, w: number, h: number): void {
  if (x < d[o]) d[o] = x;
  if (y < d[o + 1]) d[o + 1] = y;
  if (x + w > d[o + 2]) d[o + 2] = x + w;
  if (y + h > d[o + 3]) d[o + 3] = y + h;
}

function clearDirty(f: Field): void {
  clearBounds(f.dirty, 0);
  clearBounds(f.dirty, 4);
}

function drawRestingAll(f: Field): void {
  const { n, colour, restRect, moving, u32, width, height } = f;
  for (let i = 0; i < n; i++) {
    if (colour[i] === 0 || moving[i] === 1) continue;
    fillRect(
      u32,
      width,
      restRect[i * 4],
      restRect[i * 4 + 1],
      restRect[i * 4 + 2],
      restRect[i * 4 + 3],
      colour[i],
      0,
      0,
      width,
      height,
    );
  }
}

function drawMovingAll(f: Field, x0: number, y0: number, x1: number, y1: number, track: boolean): void {
  const { n, colour, moving, u32, width, out, dirty } = f;
  for (let i = 0; i < n; i++) {
    if (colour[i] === 0 || moving[i] !== 1) continue;
    movingRect(i, f, out);
    if (track) addBounds(dirty, 4, out[0], out[1], out[2], out[3]);
    fillRect(u32, width, out[0], out[1], out[2], out[3], colour[i], x0, y0, x1, y1);
  }
}

/**
 * Draws everything into the whole buffer (resting squares where they are at home, moving ones where they
 * are now) and sets `f.region` to the whole canvas. Upload it with putImageData.
 */
export function drawFull(f: Field): void {
  f.u32.fill(0);
  drawRestingAll(f);
  clearBounds(f.dirty, 4);
  drawMovingAll(f, 0, 0, f.width, f.height, true);
  for (let k = 0; k < 4; k++) f.dirty[k] = f.dirty[4 + k];
  f.region[0] = 0;
  f.region[1] = 0;
  f.region[2] = f.width;
  f.region[3] = f.height;
}

/**
 * Draws only what changed since the last frame. Returns false if nothing needs uploading; otherwise
 * `f.region` (x, y, w, h in device px) is the rectangle to pass to putImageData.
 */
export function drawFrame(f: Field): boolean {
  const { n, colour, moving, dirty, out, width, height, u32, restRect } = f;
  clearBounds(dirty, 4);
  for (let i = 0; i < n; i++) {
    if (colour[i] === 0 || moving[i] !== 1) continue;
    movingRect(i, f, out);
    addBounds(dirty, 4, out[0], out[1], out[2], out[3]);
    addBounds(dirty, 4, restRect[i * 4], restRect[i * 4 + 1], restRect[i * 4 + 2], restRect[i * 4 + 3]);
  }
  const rx0 = Math.max(0, Math.min(dirty[0], dirty[4]));
  const ry0 = Math.max(0, Math.min(dirty[1], dirty[5]));
  const rx1 = Math.min(width, Math.max(dirty[2], dirty[6]));
  const ry1 = Math.min(height, Math.max(dirty[3], dirty[7]));
  for (let k = 0; k < 4; k++) dirty[k] = dirty[4 + k];
  if (rx0 >= rx1 || ry0 >= ry1) return false;
  if ((rx1 - rx0) * (ry1 - ry0) > 0.6 * width * height) {
    drawFull(f); // also leaves this frame's moving bounds as next frame's "last"
    return true;
  }
  for (let row = ry0; row < ry1; row++) u32.fill(0, row * width + rx0, row * width + rx1);
  const D = f.dpr;
  const c0 = Math.max(0, Math.floor((rx0 / D - f.spill) / f.cellW) - 1);
  const c1 = Math.min(f.cols - 1, Math.ceil((rx1 / D - f.spill) / f.cellW) + 1);
  const r0 = Math.max(0, Math.floor((ry0 / D - f.spill) / f.cellH) - 1);
  const r1 = Math.min(f.rows - 1, Math.ceil((ry1 / D - f.spill) / f.cellH) + 1);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const i = r * f.cols + c;
      if (colour[i] === 0 || moving[i] === 1) continue;
      fillRect(
        u32,
        width,
        restRect[i * 4],
        restRect[i * 4 + 1],
        restRect[i * 4 + 2],
        restRect[i * 4 + 3],
        colour[i],
        rx0,
        ry0,
        rx1,
        ry1,
      );
    }
  }
  drawMovingAll(f, rx0, ry0, rx1, ry1, false);
  f.region[0] = rx0;
  f.region[1] = ry0;
  f.region[2] = rx1 - rx0;
  f.region[3] = ry1 - ry0;
  return true;
}
