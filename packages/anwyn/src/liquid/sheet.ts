// An elastic sheet: a grid of points that can be dragged along, pull on each other, and flow back. Pure: no DOM.
import { clamp } from "../internal/math";

/** Pull between neighbours, pull towards home, and friction, in 1/s², 1/s² and 1/s. */
const TENSION = 520;
const HOME = 30;
const DRAG = 5.2;
/** The furthest a point goes, and the size of the hand, in px. */
const FURTHEST = 130;
const HAND = 105;
/** Under this many px and px/s nothing can be seen to move. */
const STILL = 0.12;

export interface Sheet {
  cols: number;
  rows: number;
  /** Px between points. */
  cell: number;
  /** How far each point is from home, as x, y pairs in px. */
  offsets: Float32Array;
  speeds: Float32Array;
}

/** A sheet for a box of this size. Fine enough to bend smoothly, coarse enough to cost nothing. */
export function createSheet(width: number, height: number): Sheet {
  const cell = clamp(Math.sqrt((width * height) / 4200), 8, 40);
  const cols = Math.ceil(width / cell) + 1;
  const rows = Math.ceil(height / cell) + 1;
  const size = cols * rows * 2;
  return { cols, rows, cell, offsets: new Float32Array(size), speeds: new Float32Array(size) };
}

/** Drags the sheet along near (x, y) at (vx, vy) px/s. `grip` is how firmly, 0 to 1. */
export function pull(sheet: Sheet, x: number, y: number, vx: number, vy: number, grip: number): void {
  const { cols, rows, cell, speeds } = sheet;
  const reach = HAND * 2;
  const from = [Math.max(0, Math.floor((x - reach) / cell)), Math.max(0, Math.floor((y - reach) / cell))];
  const to = [Math.min(cols - 1, Math.ceil((x + reach) / cell)), Math.min(rows - 1, Math.ceil((y + reach) / cell))];
  for (let row = from[1]; row <= to[1]; row++)
    for (let col = from[0]; col <= to[0]; col++) {
      const near = grip * Math.exp(-((col * cell - x) ** 2 + (row * cell - y) ** 2) / (HAND * HAND));
      const i = (row * cols + col) * 2;
      speeds[i] += (vx - speeds[i]) * near;
      speeds[i + 1] += (vy - speeds[i + 1]) * near;
    }
}

/** Pushes the sheet outwards from (x, y), like a finger put down on it. */
export function press(sheet: Sheet, x: number, y: number, speed: number): void {
  const { cols, rows, cell, speeds } = sheet;
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const dx = (col * cell - x) / HAND;
      const dy = (row * cell - y) / HAND;
      const near = Math.exp(-(dx * dx + dy * dy)) * speed;
      const i = (row * cols + col) * 2;
      speeds[i] += dx * near;
      speeds[i + 1] += dy * near;
    }
}

/** Moves the sheet on by `dt` seconds (at most 1/60, or it shakes itself apart). False once it lies still. */
export function flow(sheet: Sheet, dt: number): boolean {
  const { cols, rows, offsets, speeds } = sheet;
  const width = cols * 2;
  const last = rows - 1;
  const keep = Math.exp(-DRAG * dt);
  let most = 0;
  for (let row = 0; row < rows; row++) {
    const up = row > 0 ? -width : 0;
    const down = row < last ? width : 0;
    for (let col = 0; col < cols; col++) {
      const at = (row * cols + col) * 2;
      const left = col > 0 ? -2 : 0;
      const right = col < cols - 1 ? 2 : 0;
      for (let i = at; i < at + 2; i++) {
        const here = offsets[i];
        const pulled = offsets[i + left] + offsets[i + right] + offsets[i + up] + offsets[i + down] - 4 * here;
        speeds[i] = (speeds[i] + (TENSION * pulled - HOME * here) * dt) * keep;
      }
    }
  }
  for (let i = 0; i < offsets.length; i++) {
    offsets[i] = clamp(offsets[i] + speeds[i] * dt, -FURTHEST, FURTHEST);
    most = Math.max(most, Math.abs(offsets[i]), Math.abs(speeds[i]) * 0.1);
  }
  if (most > STILL) return true;
  offsets.fill(0);
  speeds.fill(0);
  return false;
}
