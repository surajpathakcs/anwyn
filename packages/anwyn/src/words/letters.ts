// Cuts a word into what can move by itself.

// Scripts whose letters join or lean on each other: cut apart, they'd be drawn wrongly.
const JOINED =
  /[\p{sc=Arab}\p{sc=Syrc}\p{sc=Nkoo}\p{sc=Mong}\p{sc=Deva}\p{sc=Beng}\p{sc=Guru}\p{sc=Taml}\p{sc=Telu}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmr}\p{sc=Mymr}]/u;

export const isJoined = (text: string): boolean => JOINED.test(text);

export const graphemes = (text: string): string[] =>
  Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);

/** Pictures with colours of their own. */
export const isPicture = (text: string): boolean =>
  /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(text);

/** Letters, and the spaces between words. In a joined script, whole words. */
export const partsOf = (text: string): string[] =>
  isJoined(text) ? text.split(/(\s+)/u).filter(Boolean) : graphemes(text);

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";

/** The letters of the same kind as `like`, in the order they lie on a drum. */
export function drumFor(like: string): string {
  if (/\d/.test(like)) return DIGITS;
  return like !== like.toLowerCase() ? LOWER.toUpperCase() : LOWER;
}

/**
 * The letters a drum shows on its way from one to another, both ends included. It only turns one way. Of a long way
 * round, the last few are shown: nobody wants to wait for a whole alphabet.
 */
export function wayRound(from: string, to: string, most: number): string[] {
  if (from === to && most > 0) most = Math.max(2, most);
  // On no drum at all: there is nothing in between.
  if (from !== to && from.trim() && !drumFor(from).includes(from)) return [from, to];
  const drum = drumFor(to.trim() ? to : from);
  // The blank is just before the first letter.
  const end = to.trim() ? drum.indexOf(to) : drum.length;
  if (end < 0) return from === to ? [from, " ", to] : [from, to];
  const at = drum.indexOf(from);
  const between: string[] = [];
  for (let i = end - 1; i >= 0 && between.length < most; i--) {
    if (i === at && from !== to) break;
    between.unshift(drum[i]);
  }
  // Letters near the beginning are reached over the end.
  if (from === to || at > end) {
    for (let i = drum.length - 1; i > at && between.length < Math.min(most, 3); i--) between.unshift(drum[i]);
  }
  return [from, ...between, to];
}
