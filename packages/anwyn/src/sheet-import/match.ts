// Which column of the file is which of yours. Pure.
import type { SheetColumn } from "./types";

/** Capitals, accents, spaces and signs don't tell headings apart. */
export const bare = (text: string): string =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

/** Words that say nothing about what a column holds. */
const filler = new Set("no of the a an your their number in for to".split(" "));

const wordsOf = (text: string): string[] =>
  text
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .map(bare)
    .filter((word) => word && !filler.has(word));

/** How well a heading fits a column, from 0 to 1. */
function fit(heading: string, column: SheetColumn): number {
  const it = bare(heading);
  if (!it) return 0;
  let best = 0;
  for (const name of [column.name, column.id, ...(column.also ?? [])]) {
    if (bare(name) === it) return 1;
    const [a, b] = [new Set(wordsOf(heading)), new Set(wordsOf(name))];
    const both = [...a].filter((word) => b.has(word)).length;
    best = Math.max(best, (0.9 * both) / Math.max(a.size, b.size, 1));
  }
  return best;
}

/** For each of your columns, the place of the file's column, or null. The best fits are taken first. */
export function matchColumns(headings: readonly string[], columns: readonly SheetColumn[]): (number | null)[] {
  const pairs = columns.flatMap((column, mine) =>
    headings.map((heading, theirs) => ({ mine, theirs, how: fit(heading, column) })),
  );
  const found: (number | null)[] = columns.map(() => null);
  const taken = new Set<number>();
  for (const { mine, theirs, how } of pairs.sort((a, b) => b.how - a.how)) {
    if (how < 0.45) break;
    if (found[mine] !== null || taken.has(theirs)) continue;
    found[mine] = theirs;
    taken.add(theirs);
  }
  return found;
}

/** A first row that names at least one of the columns, or that has only words where the next has a number. */
export function hasHeading(rows: readonly (readonly string[])[], columns: readonly SheetColumn[]): boolean {
  const [first, next] = rows;
  if (rows.length < 2) return false;
  if (matchColumns(first, columns).some((at) => at !== null)) return true;
  const isNumber = (text = ""): boolean => /\d/.test(text) && /^[\s\d.,:/€$£%+-]+$/.test(text);
  return first.every((cell) => !isNumber(cell)) && next.some((cell) => isNumber(cell));
}
