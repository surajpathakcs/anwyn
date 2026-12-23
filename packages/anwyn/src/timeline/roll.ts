export interface Run {
  year: string | undefined;
  /** Where its entries start among all of them. */
  from: number;
  length: number;
}

/** Neighbours with the same year make one run. */
export function runs(years: readonly (string | undefined)[]): Run[] {
  const out: Run[] = [];
  years.forEach((year, i) => {
    const last = out.at(-1);
    if (last && last.year === year) last.length += 1;
    else out.push({ year, from: i, length: 1 });
  });
  return out;
}

export interface Wheel {
  /** What this place shows, top to bottom. */
  chars: string[];
  /** Which of them each year wants. */
  at: number[];
}

const LONGEST = 8;

/**
 * One wheel for each character, when the years are of one length and differ only in digits. A character moves on only
 * where it changes, so each change is a slide of one. Null when they can't roll and have to cross-fade.
 */
export function wheels(years: readonly string[]): Wheel[] | null {
  const length = years[0]?.length ?? 0;
  if (!length || length > LONGEST || years.some((year) => year.length !== length)) return null;
  const out: Wheel[] = [];
  for (let i = 0; i < length; i++) {
    const column = years.map((year) => year.charAt(i));
    if (column.some((c) => c !== column[0]) && !column.every((c) => /\d/.test(c))) return null;
    const chars: string[] = [];
    const at = column.map((c) => {
      if (chars.at(-1) !== c) chars.push(c);
      return chars.length - 1;
    });
    out.push({ chars, at });
  }
  return out;
}
