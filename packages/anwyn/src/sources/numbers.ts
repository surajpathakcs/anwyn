// Numbers and names. Pure.

/** "1", "1, 3", or "1–3" for three or more in a row. */
export function sayNumbers(numbers: readonly number[]): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const runs: number[][] = [];
  for (const n of sorted) {
    const run = runs.at(-1);
    if (run?.at(-1) === n - 1) run.push(n);
    else runs.push([n]);
  }
  return runs.flatMap((run) => (run.length > 2 ? [`${run[0]}–${run[run.length - 1]}`] : run.map(String))).join(", ");
}

/** Whose page it is, or nothing if the address isn't one. */
export function siteOf(href: string | undefined): string | undefined {
  if (href === undefined) return undefined;
  try {
    return new URL(href).hostname.replace(/^www\./, "") || undefined;
  } catch {
    return undefined; // a path in the app itself
  }
}

/** The order the ids come in, each once. */
export const firstTimes = (lists: Iterable<readonly string[]>): string[] => [...new Set([...lists].flat())];

export const isSame = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);
