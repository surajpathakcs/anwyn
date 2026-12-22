// The squares on screen: when each appears, how it blows off like dust, its shade, and painting them.
import { clamp, TAU } from "../internal/math";
import { LUTS, SHADES } from "./colours";
import { COLS, ROWS, type Grid } from "./raster";

const REACH = 56; // pointer radius, in CSS px
const WIND: Readonly<[number, number]> = [0.8, -0.6]; // the way dust blows off it

/** One rose's squares: their offsets and speeds, chances, and the buffers that group them by colour. */
export function createSquares() {
  const N = COLS * ROWS;
  const ox = new Float32Array(N);
  const oy = new Float32Array(N);
  const vx = new Float32Array(N);
  const vy = new Float32Array(N);
  const keyOf = new Uint8Array(N);
  const order = new Uint16Array(N);
  const counts = new Uint32Array(SHADES * 2);
  const starts = new Uint32Array(SHADES * 2);
  const fillAt = new Uint32Array(SHADES * 2);
  // Squares arrive from the ground up, a little out of step.
  const born = Float32Array.from(
    { length: N },
    (_, c) => (1 - Math.floor(c / COLS) / ROWS) * 1.1 + Math.random() * 0.4,
  );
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
  return { ox, oy, vx, vy, keyOf, order, counts, starts, fillAt, born, touchy, reach, dries, blowX, blowY };
}
export type Squares = ReturnType<typeof createSquares>;

/**
 * Moves every square one frame and picks its colour key from the light on it. `brown` and `wilt`
 * are how dried the head and the rest are; `near` says whether the pointer at mx, my disturbs them.
 */
export function moveSquares(
  { ox, oy, vx, vy, keyOf, counts, touchy, reach, dries, blowX, blowY }: Squares,
  { owner, dryAt }: Grid,
  light: Float32Array,
  cell: number,
  k: number,
  near: boolean,
  mx: number,
  my: number,
  pointerVx: number,
  pointerVy: number,
  floor: number,
  brown: number,
  wilt: number,
) {
  const N = COLS * ROWS;
  counts.fill(0);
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
          vx[c] += (0.55 * WIND[0] + 0.3 * dx * inv + 0.45 * blowX[c] + pointerVx * 0.03) * f;
          vy[c] += (0.55 * WIND[1] + 0.3 * dy * inv + 0.45 * blowY[c] + pointerVy * 0.03) * f;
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
    const dried = owner[c] === 0 ? brown : wilt;
    if (key && dried && dryAt[c] + 0.35 * (dries[c] - 0.5) > 1.2 - dried * 1.55) key += SHADES;
    keyOf[c] = key;
    if (key) counts[key]++;
  }
}

/** Grouped by colour so fillStyle is set once per shade. */
export function groupByShade({ keyOf, order, counts, starts, fillAt }: Squares) {
  const N = COLS * ROWS;
  for (let s = 0, acc = 0; s < SHADES * 2; s++) {
    starts[s] = acc;
    acc += counts[s];
  }
  fillAt.set(starts);
  for (let c = 0; c < N; c++) if (keyOf[c]) order[fillAt[keyOf[c]]++] = c;
}

/** Paints the grouped squares; `T` is the rose's clock, which the arrival of each is timed from. */
export function paintSquares(
  ctx: CanvasRenderingContext2D,
  { ox, oy, order, counts, starts, born }: Squares,
  T: number,
  cell: number,
  size: number,
  fresh: readonly string[],
) {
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
      ctx.fillRect(
        ((c % COLS) + 0.5) * cell + ox[c] - sz / 2,
        (Math.floor(c / COLS) + 0.5) * cell + oy[c] - sz / 2,
        sz,
        sz,
      );
    }
  }
}
