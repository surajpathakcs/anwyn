// What was typed or pasted, as cards. Pure.

/** The most cards one paste makes. */
export const MOST = 50;

/** A card for each line with something on it. */
export const linesOf = (text: string): string[] =>
  text
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, MOST);
