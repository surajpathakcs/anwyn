// Petals that have let go: each falls as one, then crumbles into its squares.
import { clamp, TAU } from "../internal/math";
import { LUTS, SHADES } from "./colours";
import { COLS, ROWS } from "./raster";

const DROP = 3; // seconds a fallen petal takes to reach the ground and fade
const PIECES = 12000; // most squares that can be falling at once

// Squares of fallen petals. Each petal falls as one: from its centre, swinging side to side
// (sway, swing), flipping over as it goes (flip) and drifting; each square knows where it
// sat, when the petal fell, its colour, and when and which way it crumbles off.
export function createPieces() {
  return {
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
}
export type Pieces = ReturnType<typeof createPieces>;

/** Lets petal `p` go: its squares on screen become pieces that fall together, then apart. */
export function loosen(
  piece: Pieces,
  p: number,
  T: number,
  cell: number,
  cssW: number,
  owner: Uint8Array,
  petalAt: Int16Array,
  keyOf: Uint8Array,
) {
  const N = COLS * ROWS;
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
}

// Fallen petals. Air holds them back, so they soon fall slowly; they swing side to side
// like a leaf, tilting with the swing, and flip over, going thin when edge-on. Squares
// crumble off along the way and fall on their own; everything dries and fades.
export function paintPieces(
  ctx: CanvasRenderingContext2D,
  piece: Pieces,
  T: number,
  size: number,
  fresh: readonly string[],
) {
  let falling = false;
  let style = "";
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
}
