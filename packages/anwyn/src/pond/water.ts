/** The height field of the pond: pure maths, no DOM, no React. */

// Tuned so a stone's ring has faded from view in about 3.5 to 5 seconds and the loop sleeps soon after.
export const DAMPING = 0.978;
export const SPONGE = 12; // cells
export const SPONGE_DAMPING = 0.35; // extra damping at the very edge, easing to none SPONGE cells in
// Below this peak height the steepest slope left is under about one height unit over two cells
// (under half a CSS px of bend), so zeroing the water there can't be seen.
export const CALM = 1.5;
export const SLOPE_SCALE = 40; // height difference over two cells that maps to full refraction

export interface Water {
  /** CSS pixels per cell. */
  cell: number;
  /** Grid size in cells, including one always-zero border cell on each side. */
  gw: number;
  gh: number;
  cur: Float32Array;
  prev: Float32Array;
  damp: Float32Array;
  /** Two bytes per cell (x slope, y slope), the buffer uploaded to the GPU. */
  slopes: Uint8Array;
  /** True when nothing is moving: both buffers are zero and the slopes are flat. */
  calm: boolean;
  /** How many steps in a row have been quieter than CALM. */
  quiet: number;
}

/** CSS pixels per cell: keeps the grid near 30,000 cells whatever the size, never finer than 3px. */
export function cellSize(W: number, H: number): number {
  return Math.max(3, Math.ceil(Math.sqrt((W * H) / 30000)));
}

/** Grid size in cells (with the border) for a box of W × H CSS px at `cell` px per cell. */
export function gridSize(W: number, H: number, cell: number): { gw: number; gh: number } {
  return { gw: Math.ceil(W / cell) + 2, gh: Math.ceil(H / cell) + 2 };
}

/** Fills `damp` with the damping per cell: flat in the middle, stronger near the border so waves are absorbed. */
export function fillDamping(w: Water): void {
  const { gw, gh, damp } = w;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const e = Math.min(x, y, gw - 1 - x, gh - 1 - y);
      damp[y * gw + x] = e >= SPONGE ? DAMPING : DAMPING - SPONGE_DAMPING * (1 - e / SPONGE) ** 2;
    }
  }
}

/** A still pond for a box of W × H CSS px. */
export function createWater(W: number, H: number): Water {
  const cell = cellSize(W, H);
  const { gw, gh } = gridSize(W, H, cell);
  const n = gw * gh;
  const w: Water = {
    cell,
    gw,
    gh,
    cur: new Float32Array(n),
    prev: new Float32Array(n),
    damp: new Float32Array(n),
    slopes: new Uint8Array(n * 2).fill(128),
    calm: true,
    quiet: 0,
  };
  fillDamping(w);
  return w;
}

/** A smooth cosine dimple pushed down. cx, cy and radius are in cells. */
export function drop(w: Water, cx: number, cy: number, radius: number, depth: number): void {
  const r = Math.max(1.5, radius);
  const span = Math.ceil(r);
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  for (let j = -span; j <= span; j++) {
    for (let i = -span; i <= span; i++) {
      const d = Math.sqrt(i * i + j * j);
      if (d > r) continue;
      const x = x0 + i;
      const y = y0 + j;
      if (x < 1 || y < 1 || x >= w.gw - 1 || y >= w.gh - 1) continue;
      w.cur[y * w.gw + x] -= depth * (Math.cos((d / r) * Math.PI) + 1) * 0.5;
    }
  }
  w.calm = false;
  w.quiet = 0;
}

/** One step. Returns the largest |height| left, so the caller can tell when the water is calm. */
export function stepWater(w: Water): number {
  const { gw, gh, cur, prev, damp } = w;
  let peak = 0;
  for (let y = 1; y < gh - 1; y++) {
    for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x;
      const v = ((cur[i - 1] + cur[i + 1] + cur[i - gw] + cur[i + gw]) * 0.5 - prev[i]) * damp[i];
      prev[i] = v;
      const a = v < 0 ? -v : v;
      if (a > peak) peak = a;
    }
  }
  w.cur = prev;
  w.prev = cur;
  return peak;
}

/**
 * Feeds the result of a step to the calm check. After two quiet steps in a row both buffers are zeroed
 * and `calm` becomes true; returns that. The caller then encodes and draws once more and sleeps.
 */
export function settle(w: Water, peak: number): boolean {
  w.quiet = peak < CALM ? w.quiet + 1 : 0;
  if (w.quiet < 2) return false;
  w.cur.fill(0);
  w.prev.fill(0);
  w.calm = true;
  return true;
}

/** Writes the slopes of the current heights into `w.slopes` as bytes around 128. */
export function encodeSlopes(w: Water): void {
  const { gw, gh, cur, slopes } = w;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      const gx = x > 0 && x < gw - 1 ? cur[i + 1] - cur[i - 1] : 0;
      const gy = y > 0 && y < gh - 1 ? cur[i + gw] - cur[i - gw] : 0;
      const sx = gx / SLOPE_SCALE;
      const sy = gy / SLOPE_SCALE;
      slopes[i * 2] = 128 + 127 * (sx < -1 ? -1 : sx > 1 ? 1 : sx);
      slopes[i * 2 + 1] = 128 + 127 * (sy < -1 ? -1 : sy > 1 ? 1 : sy);
    }
  }
}
