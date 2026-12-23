const PART = /^(\d+)(?:-(\d+))?$/;

/**
 * Reads "2, 5-8" as a test of a line number, counting from 1. Null means nothing usable was
 * asked for, so every line keeps its ink. It keeps the ends only: "1-999999" costs nothing.
 */
export function parseFocus(focus: string | undefined): ((line: number) => boolean) | null {
  const ranges: [number, number][] = [];
  for (const part of (focus ?? "").split(",")) {
    const found = PART.exec(part.replace(/\s/g, ""));
    if (!found) continue;
    const a = Number(found[1]);
    const b = found[2] ? Number(found[2]) : a;
    if (Math.max(a, b) >= 1) ranges.push([Math.min(a, b), Math.max(a, b)]);
  }
  if (ranges.length === 0) return null;
  return (line) => ranges.some(([from, to]) => line >= from && line <= to);
}
