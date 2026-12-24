// Which names typed text finds, the closest first, and which letters it found. For a list that opens while typing. Pure.

interface Folded {
  plain: string;
  /** For each unit of `plain`, where its letter starts and ends in the original. */
  from: number[];
  to: number[];
}

/** Without capitals or accents, remembering where every letter came from. */
function fold(text: string): Folded {
  const out: Folded = { plain: "", from: [], to: [] };
  let at = 0;
  for (const letter of text) {
    const plain = letter.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
    const end = at + letter.length;
    // An accent written by itself belongs to the letter before it.
    if (plain === "" && out.to.length > 0) out.to[out.to.length - 1] = end;
    out.from.push(...Array<number>(plain.length).fill(at));
    out.to.push(...Array<number>(plain.length).fill(end));
    out.plain += plain;
    at = end;
  }
  return out;
}

const wordsOf = (text: string): string[] => fold(text).plain.split(/\s+/).filter(Boolean);

/** Where `word` is in `text`: where it starts a word if it does, else anywhere, else -1. */
function whereIs(text: string, word: string): { at: number; isStart: boolean } {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    if (at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1])) return { at, isStart: true };
  }
  return { at: text.indexOf(word), isStart: false };
}

/** 0 it starts with the text, 1 words in it do, 2 it's inside. Null: not found. */
function score(name: string, words: readonly string[]): number | null {
  const { plain } = fold(name);
  if (plain.startsWith(words.join(" "))) return 0;
  const places = words.map((word) => whereIs(plain, word));
  if (places.some(({ at }) => at < 0)) return null;
  return places.every(({ isStart }) => isStart) ? 1 : 2;
}

/** Those whose name has every typed word, the closest first and otherwise in their own order. */
export function find<T>(items: readonly T[], text: string, nameOf: (item: T) => string): T[] {
  const words = wordsOf(text);
  if (words.length === 0) return [...items];
  return items
    .map((item) => ({ item, score: score(nameOf(item), words) }))
    .filter((one): one is { item: T; score: number } => one.score !== null)
    .sort((a, b) => a.score - b.score)
    .map(({ item }) => item);
}

export interface Part {
  text: string;
  found: boolean;
}

/** The name cut into the letters that were found and the rest, as they're written. */
export function partsOf(name: string, text: string): Part[] {
  const { plain, from, to } = fold(name);
  const found = wordsOf(text)
    .map((word) => ({ at: whereIs(plain, word).at, length: word.length }))
    .filter(({ at }) => at >= 0)
    .map(({ at, length }) => ({ start: from[at], end: to[at + length - 1] }))
    .sort((a, b) => a.start - b.start);
  const parts: Part[] = [];
  let done = 0;
  for (const { start, end } of found) {
    if (end <= done) continue;
    if (start > done) parts.push({ text: name.slice(done, start), found: false });
    parts.push({ text: name.slice(Math.max(start, done), end), found: true });
    done = end;
  }
  if (done < name.length) parts.push({ text: name.slice(done), found: false });
  return parts;
}
