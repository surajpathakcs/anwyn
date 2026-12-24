// Halves a title: at its break if it has one, else between the words that leave the halves most alike.

export function halve<T>(items: readonly T[], isBreak: (item: T) => boolean): [(T | string)[], (T | string)[]] {
  const at = items.findIndex(isBreak);
  if (at >= 0) return [items.slice(0, at), items.slice(at + 1)];
  // Markup without a break stays whole: cutting through an element would change what it says.
  if (!items.every((item) => typeof item === "string" || typeof item === "number")) return [[...items], []];

  const words = items.join("").split(/\s+/).filter(Boolean);
  if (words.length < 2) return [words, []];
  const total = words.join(" ").length;
  let best = 1;
  let gap = Infinity;
  for (let i = 1; i < words.length; i++) {
    const uneven = Math.abs(2 * words.slice(0, i).join(" ").length + 1 - total);
    if (uneven < gap) [best, gap] = [i, uneven];
  }
  return [[words.slice(0, best).join(" ")], [words.slice(best).join(" ")]];
}
