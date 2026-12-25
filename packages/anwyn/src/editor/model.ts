// What a text is made of: a row of blocks, each with its text cut into runs that look the same. Pure.
// Nothing here is ever changed in place, so an old text can be kept and put back as it was.

/** In the order they're written around the text, from the outside in. A link is outside them all. */
export const MARKS = ["bold", "italic", "underline", "strike", "code"] as const;
export type Mark = (typeof MARKS)[number];

export type Kind = "p" | "h2" | "h3" | "quote" | "code" | "ul" | "ol";

export interface Style {
  /** Each once, in the order of MARKS. */
  marks: readonly Mark[];
  link: string | null;
}
export interface Run extends Style {
  /** Never empty. A line break is "\n". */
  text: string;
}
export interface Block {
  kind: Kind;
  /** How far in it is. Only list items can be anything but 0, and by no more than one than the item before. */
  depth: number;
  runs: readonly Run[];
}
/** Never without a block. */
export type Doc = readonly Block[];

export interface Point {
  block: number;
  at: number;
}
/** From `anchor`, which stays where it is, to `focus`, which moves. */
export interface Selection {
  anchor: Point;
  focus: Point;
}
export interface Span {
  from: Point;
  to: Point;
}

/** All there is to go back to. */
export interface State {
  doc: Doc;
  sel: Selection;
  /** How the next letter looks, if that was asked for. */
  style: Style | null;
}

export const PLAIN: Style = { marks: [], link: null };
/** The deepest a list goes. */
export const DEEPEST = 8;

export const block = (kind: Kind = "p", runs: readonly Run[] = [], depth = 0): Block => ({ kind, depth, runs });
export const EMPTY: Doc = [block()];

export const isList = (kind: Kind): boolean => kind === "ul" || kind === "ol";
export const textOf = ({ runs }: Pick<Block, "runs">): string => runs.map(({ text }) => text).join("");
export const sizeOf = ({ runs }: Pick<Block, "runs">): number => runs.reduce((sum, { text }) => sum + text.length, 0);
export const lengthOf = (doc: Doc): number => doc.reduce((sum, one) => sum + sizeOf(one), 0);
/** Nothing in it that can be read. */
export const isBlank = (doc: Doc): boolean => doc.every((one) => textOf(one).trim() === "");

export const isBefore = (a: Point, b: Point): boolean => a.block < b.block || (a.block === b.block && a.at < b.at);
export const isSame = (a: Point, b: Point): boolean => a.block === b.block && a.at === b.at;
export const spanOf = ({ anchor, focus }: Selection): Span =>
  isBefore(focus, anchor) ? { from: focus, to: anchor } : { from: anchor, to: focus };
export const caret = (at: Point): Selection => ({ anchor: at, focus: at });
export const isCaret = ({ anchor, focus }: Selection): boolean => isSame(anchor, focus);
export const endOf = (doc: Doc): Point => ({ block: doc.length - 1, at: sizeOf(doc[doc.length - 1]) });

/** The nearest place that there is. */
export function within(doc: Doc, { block: at, at: letter }: Point): Point {
  if (at < 0) return { block: 0, at: 0 };
  if (at >= doc.length) return endOf(doc);
  return { block: at, at: Math.max(0, Math.min(letter, sizeOf(doc[at]))) };
}

export const orderMarks = (marks: readonly Mark[]): Mark[] => MARKS.filter((mark) => marks.includes(mark));
export const sameStyle = (a: Style, b: Style): boolean =>
  a.link === b.link && a.marks.length === b.marks.length && a.marks.every((mark, i) => mark === b.marks[i]);

/** What goes in as text: no control characters, nothing that takes no room, and one kind of line break. */
export const clean = (text: string): string =>
  // eslint-disable-next-line no-control-regex -- it is these that have to go
  text.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b\u2060\ufeff]/g, "");

/** `text` without any `letter` at its end. A regular expression would begin again at each one in the midst of it. */
export function trimEnd(text: string, letter: string): string {
  let end = text.length;
  while (end > 0 && text[end - 1] === letter) end--;
  return text.slice(0, end);
}

/** Line breaks look like nothing, so they have only what the letters on both their sides have. */
function plainBreaks(runs: readonly Run[]): readonly Run[] {
  if (!runs.some(({ text }) => text.includes("\n"))) return runs;
  const parts = runs.flatMap((run) => run.text.split(/(\n+)/).flatMap((text) => (text ? [{ ...run, text }] : [])));
  /** The style of the letters that come next, for each part. */
  const nexts: Style[] = [];
  for (let i = parts.length - 1, next: Style = PLAIN; i >= 0; i--) {
    if (!parts[i].text.startsWith("\n")) next = parts[i];
    nexts[i] = next;
  }
  let before: Style = PLAIN;
  return parts.map((part, i) => {
    if (!part.text.startsWith("\n")) return (before = part);
    const next = nexts[i];
    const marks = before.marks.filter((mark) => next.marks.includes(mark));
    return { text: part.text, marks, link: before.link === next.link ? before.link : null };
  });
}

/** Without empty runs, and with those that look the same made one. */
export function tidyRuns(runs: readonly Run[]): Run[] {
  const out: Run[] = [];
  for (const run of plainBreaks(runs)) {
    if (run.text === "") continue;
    const last = out.at(-1);
    if (last && sameStyle(last, run)) out[out.length - 1] = { ...last, text: last.text + run.text };
    else out.push(run);
  }
  return out;
}

const sameRuns = (a: readonly Run[], b: readonly Run[]): boolean =>
  a.length === b.length && a.every((run, i) => run.text === b[i].text && sameStyle(run, b[i]));

export function sliceRuns(runs: readonly Run[], from: number, to = Infinity): Run[] {
  const out: Run[] = [];
  let at = 0;
  for (const run of runs) {
    const text = run.text.slice(Math.max(0, from - at), Math.max(0, to - at));
    if (text) out.push(text === run.text ? run : { ...run, text });
    at += run.text.length;
  }
  return out;
}

/** The letters as code has them: no marks and no links. */
export const bareRuns = (runs: readonly Run[]): Run[] => {
  const text = textOf({ runs });
  return text ? [{ ...PLAIN, text }] : [];
};

/** Blocks whose runs are known to be in order: a long text has many, and only one of them changes at a time. */
const known = new WeakSet<Block>();

/** Puts right what a change may have left: runs that belong together, items that hang in the air. */
export function tidy(blocks: readonly Block[]): Doc {
  if (blocks.length === 0) return EMPTY;
  let before = -1;
  return blocks.map((one) => {
    const depth = isList(one.kind) ? Math.max(0, Math.min(one.depth, before + 1, DEEPEST)) : 0;
    before = isList(one.kind) ? depth : -1;
    if (known.has(one) && one.depth === depth) return one;
    const runs = one.kind === "code" ? bareRuns(one.runs) : tidyRuns(one.runs);
    const isKept = sameRuns(runs, one.runs);
    const right = isKept && depth === one.depth ? one : { kind: one.kind, depth, runs: isKept ? one.runs : runs };
    known.add(right);
    return right;
  });
}

/** What's wrong with it, or null. For the tests: nothing else should ever need to ask. */
export function faultOf(doc: Doc): string | null {
  if (doc.length === 0) return "no blocks";
  let before = -1;
  for (const [i, { kind, depth, runs }] of doc.entries()) {
    if (isList(kind) ? depth < 0 || depth > before + 1 || depth > DEEPEST : depth !== 0) return `${i}: depth ${depth}`;
    before = isList(kind) ? depth : -1;
    if (!sameRuns(tidyRuns(runs), runs)) return `${i}: runs that aren't tidy`;
    for (const [n, run] of runs.entries()) {
      if (run.text === "") return `${i}: an empty run`;
      if (n > 0 && sameStyle(run, runs[n - 1])) return `${i}: two runs that are one`;
      if (orderMarks(run.marks).join() !== run.marks.join()) return `${i}: marks out of order`;
      if (kind === "code" && !sameStyle(run, PLAIN)) return `${i}: marks in code`;
      if (run.text.includes("\r")) return `${i}: a carriage return`;
    }
  }
  return null;
}
