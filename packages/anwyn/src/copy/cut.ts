// Where a long value is cut: the end is kept whole, and the start gives way. Pure.
const TAIL = 8;

export function cut(value: string): readonly [head: string, tail: string] {
  const chars = Array.from(value);
  if (chars.length <= TAIL + 4) return [value, ""];
  return [chars.slice(0, -TAIL).join(""), chars.slice(-TAIL).join("")];
}
