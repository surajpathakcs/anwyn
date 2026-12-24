// Which pages the row shows. Pure.

/** A page, or the pages left out before or after the current one. */
export type Cell = number | "before" | "after";

/** At least one page, and a whole number of them. */
export const count = (pages: number): number => Math.max(1, Math.floor(pages) || 1);

/** A page that exists. */
export const hold = (page: number, pages: number): number => Math.min(pages, Math.max(1, Math.round(page) || 1));

const run = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * The row, always as long whichever page it's on: the first, the last, the current with `around` on each side, and the
 * two gaps. Near an end a gap's place goes to more pages. A gap never stands for just one page.
 */
export function cells(page: number, pages: number, around: number): Cell[] {
  const side = Math.max(0, Math.floor(around) || 0);
  const length = 2 * side + 5;
  if (pages <= length) return run(1, pages);
  if (page <= side + 3) return [...run(1, length - 2), "after", pages];
  if (page >= pages - side - 2) return [1, "before", ...run(pages - length + 3, pages)];
  return [1, "before", ...run(page - side, page + side), "after", pages];
}

/** The pages a gap stands for. */
export function gap(row: readonly Cell[], at: number): [from: number, to: number] {
  return [Number(row[at - 1]) + 1, Number(row[at + 1]) - 1];
}

/** The page that was typed, held to the pages there are, or null for none. */
export function read(text: string, pages: number): number | null {
  const digits = text.normalize("NFKC").trim();
  return /^\d+$/.test(digits) ? hold(Number(digits), pages) : null;
}
