// Where a long value is cut: the end is kept whole, and the start gives way. Pure.
const TAIL = 8;

/** What a reader takes for one character each: a family of emoji is one. By code point where the browser can't say. */
function letters(value: string): string[] {
  if (typeof Intl.Segmenter !== "function") return Array.from(value);
  return Array.from(new Intl.Segmenter().segment(value), (part) => part.segment);
}

export function cut(value: string): readonly [head: string, tail: string] {
  const chars = letters(value);
  if (chars.length <= TAIL + 4) return [value, ""];
  return [chars.slice(0, -TAIL).join(""), chars.slice(-TAIL).join("")];
}
