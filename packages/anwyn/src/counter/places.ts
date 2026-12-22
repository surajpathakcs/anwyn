// Turns a number into its places: digits that roll, and marks that stand still. Pure.

/** One place in a written number. Its key stays the same as the number changes, so ones stay ones. */
export type Place = { key: string; kind: "digit"; digit: number } | { key: string; kind: "mark"; text: string };

/** The ten digits as `format` writes them: ٠١٢ or ०१२ in some languages. */
export function digitsOf(format: Intl.NumberFormat): string[] {
  const { locale, numberingSystem } = format.resolvedOptions();
  const plain = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
  return Array.from({ length: 10 }, (_, n) => plain.format(n));
}

export function placesOf(format: Intl.NumberFormat, digits: readonly string[], value: number): Place[] {
  const parts = format.formatToParts(value);
  // Whole digits are counted from the right, so 99 to 100 adds one on the left.
  let whole = parts.reduce((n, part) => (part.type === "integer" ? n + Array.from(part.value).length : n), 0);
  let decimals = 0;
  let marks = 0;
  return parts.flatMap((part): Place[] => {
    if (part.type === "integer" || part.type === "fraction") {
      const place = part.type === "integer" ? () => `w${--whole}` : () => `d${decimals++}`;
      return Array.from(part.value, (char) => ({ key: place(), kind: "digit", digit: digits.indexOf(char) }));
    }
    const key = part.type === "group" ? `g${whole}` : `${part.type}${marks++}`;
    return [{ key, kind: "mark", text: part.value }];
  });
}

/** Where a wheel at `from` (which may have turned many times) stops to show `digit`, going up or down. */
export function turnTo(from: number, digit: number, up: boolean): number {
  const at = ((from % 10) + 10) % 10;
  return up ? from + ((digit - at + 10) % 10) : from - ((at - digit + 10) % 10);
}

/** `next`, with the keys that have just gone from `last` still in their old places. */
export function withLeaving<T extends { key: string }>(
  last: readonly T[],
  next: readonly T[],
): (T & { leaving: boolean })[] {
  const staying = new Set(next.map(({ key }) => key));
  const out = next.map((item) => ({ ...item, leaving: false }));
  last.forEach((item, i) => {
    if (staying.has(item.key)) return;
    const after = last.slice(i + 1).find(({ key }) => staying.has(key));
    const at = after ? out.findIndex(({ key }) => key === after.key) : out.length;
    out.splice(at, 0, { ...item, leaving: true });
  });
  return out;
}
