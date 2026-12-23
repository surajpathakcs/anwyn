import { clamp } from "../internal/math";

/** The colours of a picture's rows, added up from the top in linear light, so any stretch of it is one subtraction. */
export interface Rows {
  count: number;
  sums: readonly [Float64Array, Float64Array, Float64Array];
}

const GAMMA = 2.2;

/** Adds up a grid of RGBA bytes, `cols` across. */
export function addRows(grid: ArrayLike<number>, cols: number): Rows {
  const count = Math.floor(grid.length / 4 / cols);
  const sums = [0, 1, 2].map((channel) => {
    const sum = new Float64Array(count + 1);
    for (let y = 0; y < count; y++) {
      let row = 0;
      for (let x = 0; x < cols; x++) row += (grid[(y * cols + x) * 4 + channel] / 255) ** GAMMA;
      sum[y + 1] = sum[y] + row / cols;
    }
    return sum;
  });
  return { count, sums: [sums[0], sums[1], sums[2]] };
}

function sumTo(sum: Float64Array, row: number): number {
  const whole = Math.min(Math.floor(row), sum.length - 2);
  return sum[whole] + (sum[whole + 1] - sum[whole]) * (row - whole);
}

/** Writes the average colour between two heights (0 to 1 of the picture) into `out`, as 0 to 1 for a screen. */
export function averageOf({ count, sums }: Rows, from: number, to: number, out: Float32Array): void {
  const a = clamp(from) * count;
  const b = Math.max(a + 1e-3, clamp(to) * count);
  for (let i = 0; i < 3; i++) out[i] = clamp((sumTo(sums[i], b) - sumTo(sums[i], a)) / (b - a)) ** (1 / GAMMA);
}
