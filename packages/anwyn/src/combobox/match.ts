// What typed text finds, in what order, and which letters it found. Pure.

export interface Findable {
  label: string;
  keywords?: string;
  group?: string;
}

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

const tidy = (text: string): string => fold(text).plain.trim().replace(/\s+/g, " ");

/** Where `word` starts a word of `text`, or -1. */
function wordStart(text: string, word: string): number {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    if (at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1])) return at;
  }
  return -1;
}

/** 0 the label starts with it, 1 words in it do, 2 it's inside, 3 only the keywords have it. Null: not found. */
function score(option: Findable, typed: string, words: string[]): number | null {
  const label = tidy(option.label);
  if (label.startsWith(typed)) return 0;
  if (words.every((word) => wordStart(label, word) >= 0)) return 1;
  if (words.every((word) => label.includes(word))) return 2;
  const hidden = tidy(option.keywords ?? "");
  return words.every((word) => label.includes(word) || hidden.includes(word)) ? 3 : null;
}

/** The options that have every typed word, best first within their group. Groups stay where they were. */
export function rank<T extends Findable>(options: readonly T[], text: string): T[] {
  const typed = tidy(text);
  const words = typed === "" ? [] : typed.split(" ");
  const groups = new Map<string | undefined, { option: T; score: number }[]>();
  for (const option of options) {
    let group = groups.get(option.group);
    if (!group) groups.set(option.group, (group = []));
    const found = typed === "" ? 0 : score(option, typed, words);
    if (found !== null) group.push({ option, score: found });
  }
  return [...groups.values()].flatMap((group) => group.sort((a, b) => a.score - b.score).map((one) => one.option));
}

/** Whether one of the labels already says just this. */
export const isTaken = (options: readonly Findable[], text: string): boolean =>
  options.some((option) => tidy(option.label) === tidy(text));

export interface Part {
  text: string;
  found: boolean;
}

/** The label cut into the letters that were found and the rest, as they're written. */
export function parts(label: string, text: string): Part[] {
  const { plain, from, to } = fold(label);
  const found: [number, number][] = [];
  for (const word of tidy(text).split(" ")) {
    if (word === "") continue;
    const start = wordStart(plain, word);
    const at = start >= 0 ? start : plain.indexOf(word);
    if (at >= 0) found.push([from[at], to[at + word.length - 1]]);
  }
  found.sort((a, b) => a[0] - b[0]);
  const out: Part[] = [];
  let done = 0;
  for (const [start, end] of found) {
    if (end <= done) continue;
    const begin = Math.max(start, done);
    const last = out.at(-1);
    if (begin > done) out.push({ text: label.slice(done, begin), found: false });
    if (last?.found && begin === done) last.text += label.slice(begin, end);
    else out.push({ text: label.slice(begin, end), found: true });
    done = end;
  }
  if (done < label.length) out.push({ text: label.slice(done), found: false });
  return out;
}
