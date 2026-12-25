// How the text looks: marks, links, and the forms of its blocks. Pure.
import { mapRuns, styleAt, type Edit } from "./edit";
import {
  DEEPEST,
  isCaret,
  isList,
  orderMarks,
  sizeOf,
  sliceRuns,
  spanOf,
  textOf,
  tidy,
  type Block,
  type Doc,
  type Kind,
  type Mark,
  type Point,
  type Run,
  type Selection,
  type Span,
  type Style,
} from "./model";

/** The blocks that a selection touches. One that it only reaches the start of isn't meant. */
export function touched({ from, to }: Span): { first: number; last: number } {
  return { first: from.block, last: to.block > from.block && to.at === 0 ? to.block - 1 : to.block };
}

const runsIn = (doc: Doc, { from, to }: Span): Run[] =>
  doc
    .slice(from.block, to.block + 1)
    .flatMap((one, i) =>
      one.kind === "code"
        ? []
        : sliceRuns(one.runs, i === 0 ? from.at : 0, from.block + i === to.block ? to.at : undefined),
    );

/** The marks that all of a selection has, or that what's typed at the caret will have. */
export function marksOf(doc: Doc, sel: Selection): readonly Mark[] {
  if (isCaret(sel)) return styleAt(doc, sel.focus).marks;
  const runs = runsIn(doc, spanOf(sel));
  const seen = runs.filter(({ text }) => text.trim() !== "");
  const all = seen.length > 0 ? seen : runs;
  return all.length > 0 ? all[0].marks.filter((mark) => all.every(({ marks }) => marks.includes(mark))) : [];
}

export const flip = (marks: readonly Mark[], mark: Mark): Mark[] =>
  marks.includes(mark) ? marks.filter((one) => one !== mark) : orderMarks([...marks, mark]);

export function setMark(doc: Doc, span: Span, mark: Mark, on: boolean): Doc {
  return mapRuns(doc, span, (run) =>
    run.marks.includes(mark) === on ? run : { ...run, marks: flip(run.marks, mark) },
  );
}

export const setLink = (doc: Doc, span: Span, link: string | null): Doc =>
  mapRuns(doc, span, (run) => (run.text === "\n" ? run : { ...run, link }));

/** The link around a place, all of it. At its very end you're still in it, as it can be changed from there. */
export function linkAt(doc: Doc, { block: index, at }: Point): (Span & { link: string }) | null {
  const spans: { from: number; to: number; link: string | null }[] = [];
  let end = 0;
  for (const { text, link } of doc[index].runs) {
    const last = spans.at(-1);
    if (last?.link === link) last.to += text.length;
    else spans.push({ from: end, to: end + text.length, link });
    end += text.length;
  }
  const found =
    spans.find(({ from, to, link }) => link !== null && from < at && at < to) ??
    spans.find(({ from, to, link }) => link !== null && from <= at && at <= to);
  if (!found || found.link === null) return null;
  return { from: { block: index, at: found.from }, to: { block: index, at: found.to }, link: found.link };
}

/** The form that all touched blocks have, or null. */
export function kindOf(doc: Doc, sel: Selection): Kind | null {
  const { first, last } = touched(spanOf(sel));
  const { kind } = doc[first];
  return doc.slice(first, last + 1).every((one) => one.kind === kind) ? kind : null;
}

/** Gives the touched blocks a form, or if they all have it, makes them plain. */
export function toggleKind(doc: Doc, sel: Selection, kind: Kind): { doc: Doc; sel: Selection } {
  const { first, last } = touched(spanOf(sel));
  const to = kindOf(doc, sel) === kind ? "p" : kind;
  const chosen = doc.slice(first, last + 1);
  const rest = (blocks: readonly Block[]): Doc => tidy([...doc.slice(0, first), ...blocks, ...doc.slice(last + 1)]);
  if (to !== "code" || chosen.length === 1) {
    return { doc: rest(chosen.map((one) => ({ ...one, kind: to, depth: isList(to) ? one.depth : 0 }))), sel };
  }
  // Several lines become one piece of code.
  const move = ({ block: index, at }: Point): Point => {
    if (index < first) return { block: index, at };
    if (index > last) return { block: index - (last - first), at };
    return { block: first, at: at + chosen.slice(0, index - first).reduce((sum, one) => sum + sizeOf(one) + 1, 0) };
  };
  const text = chosen.map(textOf).join("\n");
  const code: Block = { kind: "code", depth: 0, runs: text ? [{ text, marks: [], link: null }] : [] };
  return { doc: rest([code]), sel: { anchor: move(sel.anchor), focus: move(sel.focus) } };
}

/** Moves the touched items in or out, those beneath them too. Null if none of them can. */
export function indent(doc: Doc, sel: Selection, by: 1 | -1): Doc | null {
  const { first, last } = touched(spanOf(sel));
  if (!isList(doc[first].kind)) return null;
  const top = doc[first].depth;
  if (by === -1 && top === 0) return null;
  if (by === 1) {
    const before = first > 0 && isList(doc[first - 1].kind) ? doc[first - 1].depth : -1;
    if (top > before || top >= DEEPEST) return null;
  }
  let end = last;
  while (end + 1 < doc.length && isList(doc[end + 1].kind) && doc[end + 1].depth > doc[last].depth) end++;
  return tidy(
    doc.map((one, i) =>
      i >= first && i <= end && isList(one.kind) ? { ...one, depth: Math.max(0, one.depth + by) } : one,
    ),
  );
}

const STARTS: readonly [RegExp, Kind][] = [
  [/^# $/, "h2"],
  [/^#{2,3} $/, "h3"],
  [/^[-*] $/, "ul"],
  [/^1[.)] $/, "ol"],
  [/^> $/, "quote"],
  [/^```$/, "code"],
];
const PAIRS: readonly [RegExp, Mark, number][] = [
  [/(?:^|[^*\p{L}\p{N}])(\*\*([^\s*](?:[^*\n]*[^\s*])?)\*\*)$/u, "bold", 2],
  [/(?:^|[^`\p{L}\p{N}])(`([^`\n]+)`)$/u, "code", 1],
];

/** What was just typed, read as Markdown. `style` is how the text after it should look. Null if it's only text. */
export function markdown(
  doc: Doc,
  { block: index, at }: Point,
  may: { kind: (kind: Kind) => boolean; mark: (mark: Mark) => boolean },
): (Edit & { style?: Style }) | null {
  const one = doc[index];
  if (one.kind === "code") return null;
  const text = textOf(one).slice(0, at);
  const kind = one.kind === "p" ? STARTS.find(([sign]) => sign.test(text))?.[1] : undefined;
  if (kind && may.kind(kind)) {
    const next = tidy([
      ...doc.slice(0, index),
      { ...one, kind, runs: sliceRuns(one.runs, at) },
      ...doc.slice(index + 1),
    ]);
    return { doc: next, caret: { block: index, at: 0 } };
  }
  for (const [sign, mark, width] of PAIRS) {
    const found = sign.exec(text);
    if (!found || !may.mark(mark)) continue;
    const from = at - found[1].length;
    const inner = sliceRuns(one.runs, from + width, at - width);
    // In code these signs are only letters.
    if (sliceRuns(one.runs, from, at).some(({ marks }) => marks.includes("code"))) continue;
    const style = { ...styleAt(doc, { block: index, at: from + 1 }), link: null };
    const runs = [
      ...sliceRuns(one.runs, 0, from),
      ...inner.map((run) => ({ ...run, marks: orderMarks([...run.marks, mark]) })),
      ...sliceRuns(one.runs, at),
    ];
    return {
      doc: tidy([...doc.slice(0, index), { ...one, runs }, ...doc.slice(index + 1)]),
      caret: { block: index, at: at - 2 * width },
      style,
    };
  }
  return null;
}
