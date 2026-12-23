/** Round numbers from at or below `min` to at or above `max`, about `count` steps apart. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  const low = Math.min(min, max);
  let high = Math.max(min, max);
  if (high === low) high = low + 1;
  const rough = (high - low) / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * ([1, 2, 2.5, 5, 10].find((m) => m * power >= rough) ?? 10);
  const first = Math.floor(low / step + 1e-9);
  const last = Math.ceil(high / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, n) => Number(((first + n) * step).toPrecision(12)));
}

/** `count` equal slots across `width`: where each one's middle is, and how wide it is. */
export function bands(count: number, width: number): { step: number; centre: (n: number) => number } {
  const step = width / Math.max(1, count);
  return { step, centre: (n) => step * (n + 0.5) };
}

/** The point nearest `at` when `count` points are spread from 0 to `width`, ends included or centred in slots. */
export function nearest(at: number, width: number, count: number, slots: boolean): number {
  if (count < 2 || width <= 0) return 0;
  const n = slots ? Math.floor((at / width) * count) : Math.round((at / width) * (count - 1));
  return Math.min(count - 1, Math.max(0, n));
}

/** The same shape read at `count` places, so a morph can start from a line with a different number of points. */
export function resample(values: readonly number[], count: number): number[] {
  return Array.from({ length: count }, (_, n) => {
    const at = count < 2 ? 0 : (n / (count - 1)) * (values.length - 1);
    const low = Math.floor(at);
    const a = values[low] ?? 0;
    const b = values[low + 1] ?? a;
    return a + (b - a) * (at - low);
  });
}
