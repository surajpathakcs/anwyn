// Points to the path of a small line, in a box 100 wide and 40 tall that may be stretched. Pure.

export interface Line {
  path: string;
  /** Where it ends, in hundredths from the top. */
  end: number;
}

export function lineOf(values: readonly number[]): Line | null {
  const points = values.filter(Number.isFinite);
  if (points.length < 2) return null;
  const low = Math.min(...points);
  const range = Math.max(...points) - low;
  // Room above and below for the stroke and the dot. A level course runs through the middle.
  const y = (v: number): number => +(range ? 36 - ((v - low) / range) * 32 : 20).toFixed(2);
  const path = points.map((v, i) => `${i ? "L" : "M"}${+((i * 100) / (points.length - 1)).toFixed(2)} ${y(v)}`);
  return { path: path.join(""), end: y(points[points.length - 1]) / 0.4 };
}
