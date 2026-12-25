// Text going in and out of a document, and what Enter, Backspace and Delete do at the edges of blocks. Pure.
// Each gives a new document, tidied, and where the caret then is.
import {
  EMPTY,
  PLAIN,
  bareRuns,
  block,
  clean,
  isBefore,
  isList,
  isSame,
  sizeOf,
  sliceRuns,
  textOf,
  tidy,
  trimEnd,
  type Block,
  type Doc,
  type Point,
  type Run,
  type Span,
  type Style,
} from "./model";

export interface Edit {
  doc: Doc;
  caret: Point;
}

const swap = (doc: Doc, from: number, count: number, blocks: readonly Block[]): Doc =>
  tidy([...doc.slice(0, from), ...blocks, ...doc.slice(from + count)]);
const cut = (one: Block, from: number, to?: number): Block => ({ ...one, runs: sliceRuns(one.runs, from, to) });
/** An empty line that has nothing to lose by going. */
const isIdle = (one: Block): boolean => ["p", "h2", "h3"].includes(one.kind) && sizeOf(one) === 0;

/** How text typed at a place looks: like the letter before it, but a link doesn't grow at its end. */
export function styleAt(doc: Doc, { block: index, at }: Point): Style {
  const { runs } = doc[index];
  const after = sliceRuns(runs, at, at + 1).at(0);
  const line = textOf(doc[index]).slice(0, at);
  // A new line goes on as the one before, if there's nothing on it yet.
  const letter = after && after.text !== "\n" ? at : trimEnd(line, "\n").length;
  const before = sliceRuns(runs, letter - 1, letter).at(0);
  if (at === 0 || (line.endsWith("\n") && letter === at)) return after ? { marks: after.marks, link: null } : PLAIN;
  if (!before) return PLAIN;
  const isIn = letter === at && before.link !== null && before.link === after?.link;
  return { marks: before.marks, link: isIn ? before.link : null };
}

export function remove(doc: Doc, { from, to }: Span): Edit {
  if (isSame(from, to)) return { doc, caret: from };
  const [first, last] = [doc[from.block], doc[to.block]];
  if (doc.length > 1 && from.block === 0 && from.at === 0 && to.block === doc.length - 1 && to.at === sizeOf(last)) {
    return { doc: EMPTY, caret: { block: 0, at: 0 } };
  }
  const whole = { ...first, runs: [...sliceRuns(first.runs, 0, from.at), ...sliceRuns(last.runs, to.at)] };
  return { doc: swap(doc, from.block, to.block - from.block + 1, [whole]), caret: from };
}

/** Text without a style looks like what it takes the place of, or else like what's before it. */
export function insertText(doc: Doc, span: Span, text: string, style?: Style): Edit {
  const isEmpty = isSame(span.from, span.to);
  const first = isEmpty ? undefined : sliceRuns(doc[span.from.block].runs, span.from.at, span.from.at + 1).at(0);
  const { marks, link } = style ?? first ?? styleAt(doc, span.from);
  const { doc: rest, caret } = remove(doc, span);
  const one = rest[caret.block];
  const runs = [
    ...sliceRuns(one.runs, 0, caret.at),
    { text: clean(text), marks, link },
    ...sliceRuns(one.runs, caret.at),
  ];
  const next = swap(rest, caret.block, 1, [{ ...one, runs }]);
  return { doc: next, caret: { block: caret.block, at: caret.at + sizeOf(next[caret.block]) - sizeOf(one) } };
}

/** Enter. */
export function split(doc: Doc, span: Span): Edit {
  const { doc: rest, caret } = remove(doc, span);
  const { block: index, at } = caret;
  const one = rest[index];
  const [head, tail] = [cut(one, 0, at), cut(one, at)];
  const next = { block: index + 1, at: 0 };
  if (one.kind === "code") {
    const text = textOf(one);
    // The second Enter at its end leaves it.
    if (at < text.length || !(text === "" || text.endsWith("\n")))
      return insertText(rest, { from: caret, to: caret }, "\n");
    if (text === "") return { doc: swap(rest, index, 1, [block()]), caret };
    return { doc: swap(rest, index, 1, [cut(one, 0, at - 1), block()]), caret: next };
  }
  if (sizeOf(one) === 0 && one.kind !== "p") {
    if (isList(one.kind) && one.depth > 0)
      return { doc: swap(rest, index, 1, [{ ...one, depth: one.depth - 1 }]), caret };
    if (isList(one.kind) || one.kind === "quote") return { doc: swap(rest, index, 1, [block()]), caret };
  }
  const isHeading = one.kind === "h2" || one.kind === "h3";
  if (isHeading && at === 0 && sizeOf(one) > 0) return { doc: swap(rest, index, 1, [block(), one]), caret: next };
  if (isHeading && at === sizeOf(one)) return { doc: swap(rest, index, 1, [head, block()]), caret: next };
  return { doc: swap(rest, index, 1, [head, tail]), caret: next };
}

/** Makes a block and the next one: the first keeps its form, unless it's an empty line. */
function join(doc: Doc, index: number): Edit {
  const [one, next] = [doc[index], doc[index + 1]];
  if (isIdle(one)) return { doc: swap(doc, index, 2, [next]), caret: { block: index, at: 0 } };
  const runs = [...one.runs, ...(one.kind === "code" ? bareRuns(next.runs) : next.runs)];
  return { doc: swap(doc, index, 2, [{ ...one, runs }]), caret: { block: index, at: sizeOf(one) } };
}

/** Backspace at the start of a block: first an item, a quote or code becomes plain text, then it joins what's before. */
export function backAtStart(doc: Doc, index: number): Edit {
  const one = doc[index];
  const isFormed = isList(one.kind) || one.kind === "quote" || one.kind === "code";
  if (isFormed || (index === 0 && one.kind !== "p")) {
    return { doc: swap(doc, index, 1, [block("p", one.runs)]), caret: { block: index, at: 0 } };
  }
  return index === 0 ? { doc, caret: { block: 0, at: 0 } } : join(doc, index - 1);
}

/** Delete at the end of a block. */
export const onAtEnd = (doc: Doc, index: number): Edit =>
  index < doc.length - 1 ? join(doc, index) : { doc, caret: { block: index, at: sizeOf(doc[index]) } };

/** A part of a document. All or some of the letters of one block are only letters, unless it's all of a special one. */
export function slice(doc: Doc, { from, to }: Span): Doc {
  if (from.block === to.block) {
    const one = doc[from.block];
    const isWhole = from.at === 0 && to.at === sizeOf(one);
    return tidy([isWhole ? { ...one, depth: 0 } : block("p", sliceRuns(one.runs, from.at, to.at))]);
  }
  const blocks = doc.slice(from.block, to.block + 1);
  const least = blocks.reduce((min, { kind, depth }) => (isList(kind) ? Math.min(min, depth) : min), Infinity);
  return tidy(
    blocks.map((one, i) => ({
      ...one,
      depth: isList(one.kind) ? one.depth - least : 0,
      runs: sliceRuns(one.runs, i === 0 ? from.at : 0, i === blocks.length - 1 ? to.at : undefined),
    })),
  );
}

/** Blocks put in at a place, as by a paste. */
export function insertBlocks(doc: Doc, span: Span, blocks: Doc): Edit {
  const { doc: rest, caret } = remove(doc, span);
  const { block: index, at } = caret;
  const one = rest[index];
  if (one.kind === "code") return insertText(rest, { from: caret, to: caret }, blocks.map(textOf).join("\n"));

  const [head, tail] = [sliceRuns(one.runs, 0, at), sliceRuns(one.runs, at)];
  const isPlain = blocks.every(({ kind }) => kind === "p");
  const isAlone = blocks.length === 1;
  const isIn = isList(one.kind) || one.kind === "quote";
  const shaped = blocks.map((it, i): Block => {
    // Plain lines put in a list are items of it.
    if (isPlain && (i === 0 || isIn)) return { ...one, runs: it.runs };
    // The first one goes on with the line it's put in, and has its own form only where there's no line yet.
    const isOwn = i > 0 || (it.kind !== "p" && at === 0 && (!isAlone || tail.length === 0));
    if (!isOwn) return { ...one, runs: it.runs };
    return isList(it.kind) && isList(one.kind) ? { ...it, depth: it.depth + one.depth } : it;
  });
  shaped[0] = { ...shaped[0], runs: [...head, ...shaped[0].runs] };
  const last = shaped[shaped.length - 1];
  const end = { block: index + shaped.length - 1, at: sizeOf(last) };
  shaped[shaped.length - 1] = { ...last, runs: [...last.runs, ...(last.kind === "code" ? bareRuns(tail) : tail)] };
  return { doc: swap(rest, index, 1, shaped), caret: end };
}

/** What was changed between two texts, by whoever wrote in the page. The caret tells which of two like letters it was. */
export function editOf(was: string, now: string, caret: number): { from: number; to: number; text: string } {
  const most = Math.min(was.length, now.length);
  const grown = now.length - was.length;
  let end = 0;
  const tail = Math.min(most, Math.max(0, now.length - caret));
  while (end < tail && was[was.length - 1 - end] === now[now.length - 1 - end]) end++;
  let from = 0;
  while (from < most - end && was[from] === now[from]) from++;
  while (end < most - from && was[was.length - 1 - end] === now[now.length - 1 - end]) end++;
  return { from, to: was.length - end, text: now.slice(from, was.length - end + grown) };
}

export const mapRuns = (doc: Doc, { from, to }: Span, change: (run: Run) => Run): Doc =>
  tidy(
    doc.map((one, i) => {
      if (i < from.block || i > to.block || one.kind === "code") return one;
      const [a, b] = [i === from.block ? from.at : 0, i === to.block ? to.at : Infinity];
      if (a >= b) return one;
      return {
        ...one,
        runs: [...sliceRuns(one.runs, 0, a), ...sliceRuns(one.runs, a, b).map(change), ...sliceRuns(one.runs, b)],
      };
    }),
  );

/** `at` after everything in `span` has gone. */
export function after(at: Point, { from, to }: Span): Point {
  if (isBefore(at, from)) return at;
  if (isBefore(at, to)) return from;
  if (at.block === to.block) return { block: from.block, at: from.at + at.at - to.at };
  return { block: at.block - (to.block - from.block), at: at.at };
}
