/** Longer runs are cut, so text written without spaces still flows. */
const LONGEST = 12;
const PIECES = new RegExp(`\\s*\\S{1,${String(LONGEST)}}\\s*`, "gu");

/** The text as words, each with the space after it. Appending text never changes the earlier ones. */
export function words(text: string): string[] {
  return text.match(PIECES) ?? [];
}

/** How many words may be shown: the last one may still be half here. */
export function ready(list: readonly string[], done: boolean): number {
  const last = list.at(-1);
  if (last === undefined) return 0;
  return done || /\s$/.test(last) || Array.from(last.trim()).length >= LONGEST ? list.length : list.length - 1;
}

/**
 * How many words to let out this frame. A steady pace that quickens with the backlog, so bursts are
 * spread out and the text never falls far behind. `carry` is the part of a word left over.
 */
export function pace(backlog: number, dt: number, carry: number): { count: number; carry: number } {
  if (backlog <= 0) return { count: 0, carry: 0 };
  const total = carry + Math.max(12, backlog / 0.5) * dt;
  const count = Math.min(backlog, Math.floor(total));
  return { count, carry: count < backlog ? total - count : 0 };
}
