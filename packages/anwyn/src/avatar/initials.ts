// What a name gives when there's no photo: a letter or two, and one of six tints. Pure.

const TITLES = /^(dr|mr|mrs|ms|miss|mx|prof|professor|sir|dame|lord|lady|rev|fr)\.?$/iu;
const ENDINGS = /^(jr|sr|ii|iii|iv|phd|md|obe|mbe)\.?$/iu;
/** Only as written in small letters: Van Morrison is a Van, Vincent van Gogh isn't. */
const SMALL =
  /^(van|von|vom|der|den|de|del|della|di|da|do|dos|das|du|la|le|ten|ter|zu|zum|zur|bin|binti|ibn|al|el|y|e|of|the|and)$/u;
/** Scripts where people do write two initials. In the others one letter says more, and two would join up as a word. */
const CASED = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Armenian}\p{N}]/u;
const LETTER = /[\p{L}\p{N}]/u;

/** The first letter as a reader sees it: an accent, a vowel sign or an emoji's skin tone stays with it. */
export function firstGrapheme(text: string): string {
  if ("Segmenter" in Intl) {
    const [first] = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text);
    return (first as Intl.SegmentData | undefined)?.segment ?? "";
  }
  return /^[^][\p{M}\p{Emoji_Modifier}\uFE0F]*(?:\u200D[^][\p{M}\p{Emoji_Modifier}\uFE0F]*)*/u.exec(text)?.[0] ?? "";
}

function wordsOf(name: string): string[] {
  let text = name.normalize("NFC").trim();
  // An address will do for a name: ada.lovelace@example.com.
  const address = /^([^\s@]+)@\S+$/u.exec(text);
  if (address) text = address[1].replace(/\+.*$/u, "").replace(/[._-]+/gu, " ");
  // What's in brackets is about the name, unless there's nothing else.
  text = text.replace(/\([^)]*\)|\[[^\]]*\]/gu, " ").trim() || text;
  const [last, first, ...more] = text.split(/\s*,\s*/u);
  // "Lovelace, Ada" is a name from a list. "King, Jr." isn't.
  if (first && !more.length && !ENDINGS.test(first)) text = `${first} ${last}`;
  return text
    .split(/[\s,]+/u)
    .map((word) => word.replace(/^\p{P}+/u, ""))
    .filter(Boolean);
}

/** One or two letters for a name; an emoji if that's all there is; "" if there's nothing. */
export function initialsOf(name: string): string {
  const all = wordsOf(name);
  const spoken = all.filter((word) => LETTER.test(firstGrapheme(word)));
  if (!spoken.length) return firstGrapheme(all.join(""));
  const drop = (words: string[], rule: RegExp, at: number): string[] =>
    words.length > 1 && rule.test(words.at(at) ?? "") ? words.toSpliced(at, 1) : words;
  const kept = drop(drop(spoken, TITLES, 0), ENDINGS, -1);
  const large = kept.filter((word) => !SMALL.test(word));
  const words = large.length ? large : kept;
  const first = firstGrapheme(words[0]);
  const last = words.length > 1 ? firstGrapheme(words[words.length - 1]) : "";
  return raise(first) + (CASED.test(first) && CASED.test(last) ? raise(last) : "");
}

/** In capitals, unless that would make two letters of one, as it does with "ß". */
function raise(letter: string): string {
  const large = letter.toUpperCase();
  return large.length === letter.length ? large : letter;
}

export const TINTS = 6;

/** Always the same tint for the same name, however it's spaced or capitalised. 0 to 5. */
export function tintOf(name: string): number {
  let hash = 0x811c9dc5;
  for (const char of name.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase())
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193);
  // The low bits of this sum move least between names that are alike, so the high ones are folded in.
  return ((hash ^ (hash >>> 15)) >>> 0) % TINTS;
}
