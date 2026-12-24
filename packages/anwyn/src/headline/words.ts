// Cuts text into the pieces that arrive: words, their letters, and the spaces between.
import type { HeadlineBy } from "./types";

export type Token = { space: string } | { word: string; parts: string[]; glued: boolean };

/** Carried from one string to the next, since "<em>Skye</em>." is one word to the eye. */
export interface Cursor {
  /** True straight after a word: what comes next must not start a new line. */
  joined: boolean;
}

// Spaces that may break a line. The no-break ones stay inside their word.
const SPACES = /([^\S\u00a0\u202f\ufeff]+)/;
const SPACELESS = /[\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u;
const PER_SIGN = /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u;
// Scripts whose letters join or lean on each other: cut apart, they'd be drawn wrongly.
const JOINED =
  /[\p{sc=Arab}\p{sc=Syrc}\p{sc=Nkoo}\p{sc=Mong}\p{sc=Deva}\p{sc=Beng}\p{sc=Guru}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmr}\p{sc=Mymr}\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u;
const PUNCTUATION = /^[\p{P}\p{S}ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ]+$/u;
const OPENING = /^[\p{Ps}\p{Pi}]+$/u;

export const graphemes = (text: string): string[] =>
  Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);

/** Where a line may break inside a run with no spaces: after a hyphen, or between the words of a spaceless script. */
function breaks(run: string, by: HeadlineBy): string[] {
  if (!SPACELESS.test(run)) return run.split(/(?<=\p{L}[-‐–—])(?=\p{L})/u);
  // By line, Chinese and Japanese are cut sign by sign, which breaks exactly where plain text would.
  const granularity = by === "line" && PER_SIGN.test(run) ? "grapheme" : "word";
  const found: string[] = [];
  let opening = "";
  for (const { segment } of new Intl.Segmenter(undefined, { granularity }).segment(run)) {
    if (OPENING.test(segment)) opening += segment;
    else if (!opening && found.length > 0 && PUNCTUATION.test(segment)) found[found.length - 1] += segment;
    else {
      found.push(opening + segment);
      opening = "";
    }
  }
  if (opening) found.push(opening);
  return found;
}

export function tokens(text: string, by: HeadlineBy, cursor: Cursor): Token[] {
  const out: Token[] = [];
  for (const run of text.split(SPACES)) {
    if (!run) continue;
    if (SPACES.test(run)) {
      out.push({ space: run });
      cursor.joined = false;
      continue;
    }
    breaks(run, by).forEach((word, i) => {
      const parts = by === "letter" && !JOINED.test(word) ? graphemes(word) : [word];
      out.push({ word, parts, glued: i === 0 && cursor.joined });
    });
    cursor.joined = true;
  }
  return out;
}
