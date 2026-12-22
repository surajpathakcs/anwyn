/** The foil's colours as one repeating stripe, the first colour again at the end so it wraps without a seam. */
export function foil(colours: string[]) {
  const step = 25 / colours.length;
  const stops = colours.map((c, i) => `${c} ${(i * step).toFixed(2)}%`);
  return `repeating-linear-gradient(115deg, ${stops.join(", ")}, ${colours[0]} 25%)`;
}
