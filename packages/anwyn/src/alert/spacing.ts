// The space between things in a column, while some of them open or close. How much of a thing is there goes from 0, shut,
// to 1, open. Pure.

/** The gap to leave before each: a whole one between two that are there, none beside one that isn't. */
export function gapsBefore(there: readonly number[], gap: number): number[] {
  let before = 0;
  return there.map((part) => {
    const size = gap * Math.min(part, before);
    before = Math.max(before, part);
    return size;
  });
}

/** Two margins that meet in a page's ordinary flow become one. */
export const collapse = (a: number, b: number): number => Math.max(a, b, 0) + Math.min(a, b, 0);

/**
 * The margin under a message in ordinary flow. Once it's hidden the margins on its two sides meet and become one, but a
 * shut box still keeps them apart: the difference is taken off here.
 */
export const marginUnder = (own: number, part: number, before: number, after: number): number =>
  own * part + (collapse(before, after) - before - after) * (1 - part);

/** What the next thing meets above it: the message's own margin, or as it goes, the one from before the message. */
export const marginPast = (own: number, part: number, before: number): number => own * part + before * (1 - part);
