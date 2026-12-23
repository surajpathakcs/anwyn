export type Point = readonly [number, number];

const f = (n: number): string => String(Math.round(n * 100) / 100);

/** A smooth line through the points that never overshoots them (Fritsch and Carlson). */
export function monotonePath(points: readonly Point[]): string {
  if (points.length === 0) return "";
  const [first] = points;
  const slopes = points.slice(1).map(([x, y], n) => {
    const [px, py] = points[n];
    return x === px ? 0 : (y - py) / (x - px);
  });
  const tangents = points.map((_, n) => {
    if (points.length === 1) return 0;
    if (n === 0) return slopes[0];
    if (n === slopes.length) return slopes[n - 1];
    const a = slopes[n - 1];
    const b = slopes[n];
    // Flat at a peak or a trough; elsewhere the harmonic mean, which stays inside the data.
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = `M${f(first[0])},${f(first[1])}`;
  for (let n = 1; n < points.length; n++) {
    const [x0, y0] = points[n - 1];
    const [x1, y1] = points[n];
    const third = (x1 - x0) / 3;
    d += `C${f(x0 + third)},${f(y0 + tangents[n - 1] * third)} ${f(x1 - third)},${f(y1 - tangents[n] * third)} ${f(x1)},${f(y1)}`;
  }
  return d;
}

/** The space between a line and the one under it. */
export function areaPath(top: readonly Point[], bottom: readonly Point[]): string {
  const back = monotonePath([...bottom].reverse());
  return top.length ? `${monotonePath(top)}L${back.slice(1)}Z` : "";
}
