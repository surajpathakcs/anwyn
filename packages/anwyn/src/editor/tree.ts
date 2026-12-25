// A document as HTML: the least there can be, and always the same for the same text. The page is drawn from this too. Pure.
import {
  MARKS,
  isBlank,
  isList,
  sizeOf,
  sliceRuns,
  textOf,
  tidyRuns,
  type Block,
  type Doc,
  type Kind,
  type Mark,
  type Run,
} from "./model";
import { loosen } from "./lines";

/** An element, or text. */
export type Twig = { tag: string; href?: string; kids: readonly Twig[] } | string;

const TAGS: Record<Mark, string> = { bold: "strong", italic: "em", underline: "u", strike: "s", code: "code" };
const NAMES: Record<Kind, string> = { p: "p", h2: "h2", h3: "h3", quote: "p", code: "code", ul: "li", ol: "li" };
const BREAK: Twig = { tag: "br", kids: [] };

/** Text with its line breaks as elements. */
const lines = (text: string): Twig[] =>
  text.split("\n").flatMap((line, i) => [...(i > 0 ? [BREAK] : []), ...(line === "" ? [] : [line])]);

/** The outermost thing that begins here goes round as many runs as it can. `depth`: 0 is the link, then MARKS. */
function wrap(runs: readonly Run[], depth: number): Twig[] {
  if (depth > MARKS.length) return runs.flatMap(({ text }) => lines(text));
  const keyOf = (run: Run): string | null =>
    depth === 0 ? run.link : run.marks.includes(MARKS[depth - 1]) ? TAGS[MARKS[depth - 1]] : null;
  const out: Twig[] = [];
  for (let i = 0; i < runs.length;) {
    const key = keyOf(runs[i]);
    let end = i + 1;
    while (end < runs.length && keyOf(runs[end]) === key) end++;
    const kids = wrap(runs.slice(i, end), depth + 1);
    if (key === null) out.push(...kids);
    else out.push(depth === 0 ? { tag: "a", href: key, kids } : { tag: key, kids });
    i = end;
  }
  return out;
}

/** Spaces that a browser would swallow are made ones it won't, and those that end a line are left out. */
function firm(one: Block): readonly Run[] {
  const text = textOf(one).trimEnd();
  const kept = loosen(text.replaceAll("\t", " "))
    .replace(/[^\S\n]+(?=\n)/g, (gap) => "\u0000".repeat(gap.length))
    .replace(/(^|\n)[ \t]|[ \t](?=[ \t])/g, (gap) => gap.replace(/[ \t]/, "\u00a0"));
  let at = 0;
  const runs = sliceRuns(one.runs, 0, text.length).flatMap((run) => {
    const own = kept.slice(at, (at += run.text.length)).replaceAll("\u0000", "");
    return own ? [{ ...run, text: own }] : [];
  });
  return tidyRuns(runs);
}

/** What was made of a block before, for the page and to keep: only a block that has changed is made again. */
const made = [new WeakMap<Block, Twig[]>(), new WeakMap<Block, Twig[]>()];

function insideOf(one: Block, isPage: boolean): Twig[] {
  const kept = made[Number(isPage)];
  const twigs = kept.get(one) ?? makeInside(one, isPage);
  kept.set(one, twigs);
  // A list may still be put in it.
  return isList(one.kind) ? [...twigs] : twigs;
}

function makeInside(one: Block, isPage: boolean): Twig[] {
  if (one.kind === "code") {
    const text = isPage ? textOf(one) : textOf(one).replace(/\n+$/, "");
    const kids: Twig[] = text === "" ? [] : [text];
    return isPage && (text === "" || text.endsWith("\n")) ? [...kids, BREAK] : kids;
  }
  const kids = wrap(isPage ? one.runs : firm(one), 0);
  // An empty line has no height without one, and a last line break shows nothing.
  const needsBreak = isPage ? sizeOf(one) === 0 || textOf(one).endsWith("\n") : kids.length === 0 && !isList(one.kind);
  return needsBreak ? [...kids, BREAK] : kids;
}

/** `isPage`: with what an editable page needs besides. */
export function treeOf(doc: Doc, isPage = false): Twig[] {
  const out: Twig[] = [];
  /** The lists that are open now, the outermost first. */
  const open: { kind: Kind; items: Twig[]; last: Twig[] }[] = [];
  let quotes: Twig[] | null = null;
  for (const one of doc) {
    const inside = insideOf(one, isPage);
    if (!isList(one.kind)) open.length = 0;
    if (one.kind !== "quote") quotes = null;
    if (isList(one.kind)) {
      open.length = Math.min(open.length, one.depth + 1);
      if (open[one.depth]?.kind !== one.kind) {
        open.length = one.depth;
        const items: Twig[] = [];
        (open.at(-1)?.last ?? out).push({ tag: one.kind, kids: items });
        open.push({ kind: one.kind, items, last: [] });
      }
      const list = open[one.depth];
      list.last = inside;
      list.items.push({ tag: "li", kids: inside });
    } else if (one.kind === "quote") {
      if (!quotes) out.push({ tag: "blockquote", kids: (quotes = []) });
      quotes.push({ tag: "p", kids: inside });
    } else if (one.kind === "code") out.push({ tag: "pre", kids: [{ tag: "code", kids: inside }] });
    // An empty heading would be one to those who go from heading to heading.
    else out.push({ tag: isPage || textOf(one).trim() !== "" ? NAMES[one.kind] : "p", kids: inside });
  }
  return out;
}

const escape = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\u00a0", "&nbsp;");

export const htmlOf = (twigs: readonly Twig[]): string =>
  twigs
    .map((twig) => {
      if (typeof twig === "string") return escape(twig);
      const { tag, href, kids } = twig;
      const address = href === undefined ? "" : ` href="${escape(href).replaceAll('"', "&quot;")}"`;
      return tag === "br" ? "<br>" : `<${tag}${address}>${htmlOf(kids)}</${tag}>`;
    })
    .join("");

/** The HTML to keep. Nothing at all if there's nothing to read, and no empty lines at the end. */
export function write(doc: Doc): string {
  if (isBlank(doc)) return "";
  let end = doc.length;
  while (["p", "h2", "h3"].includes(doc[end - 1].kind) && textOf(doc[end - 1]).trim() === "") end--;
  return htmlOf(treeOf(doc.slice(0, end)));
}

/** The same without any form, for where only text can go. */
export function plainOf(doc: Doc): string {
  const counts: number[] = [];
  return doc
    .map((one) => {
      const text = textOf(one);
      if (!isList(one.kind)) {
        counts.length = 0;
        return text;
      }
      counts.length = Math.min(counts.length, one.depth + 1);
      counts[one.depth] = one.kind === "ol" ? (counts[one.depth] ?? 0) + 1 : 0;
      return `${"  ".repeat(one.depth)}${one.kind === "ol" ? `${counts[one.depth]}.` : "-"} ${text}`;
    })
    .join("\n");
}
