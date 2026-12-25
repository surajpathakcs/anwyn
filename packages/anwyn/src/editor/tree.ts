// A document as HTML: the least there can be, and always the same for the same text. The page is drawn from this too. Pure.
import {
  MARKS,
  isBlank,
  isList,
  sizeOf,
  sliceRuns,
  textOf,
  tidyRuns,
  trimEnd,
  type Block,
  type Doc,
  type Kind,
  type Mark,
  type Run,
} from "./model";
import { loosen } from "./lines";

export interface El {
  tag: string;
  href?: string;
  kids: readonly Twig[];
}
/** An element, or text. */
export type Twig = El | string;

const TAGS: Record<Mark, string> = { bold: "strong", italic: "em", underline: "u", strike: "s", code: "code" };
const NAMES: Record<Kind, string> = { p: "p", h2: "h2", h3: "h3", quote: "p", code: "pre", ul: "li", ol: "li" };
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
    if (key === null) for (const kid of kids) out.push(kid);
    else out.push(depth === 0 ? { tag: "a", href: key, kids } : { tag: key, kids });
    i = end;
  }
  return out;
}

/** Spaces that a browser would swallow are made ones it won't, and those that end a line are left out. */
function firm(one: Block): readonly Run[] {
  const text = textOf(one).trimEnd();
  const kept = loosen(text.replaceAll("\t", " "))
    .split("\n")
    .map((line) => line.trimEnd().padEnd(line.length, "\u0000"))
    .join("\n")
    .replace(/(^|\n)[ \t]|[ \t](?=[ \t])/g, (gap) => gap.replace(/[ \t]/, "\u00a0"));
  let at = 0;
  const runs = sliceRuns(one.runs, 0, text.length).flatMap((run) => {
    const own = kept.slice(at, (at += run.text.length)).replaceAll("\u0000", "");
    return own ? [{ ...run, text: own }] : [];
  });
  return tidyRuns(runs);
}

function makeInside(one: Block, isPage: boolean): Twig[] {
  if (one.kind === "code") {
    const text = isPage ? textOf(one) : trimEnd(textOf(one), "\n");
    const kids: Twig[] = text === "" ? [] : [text];
    return isPage && (text === "" || text.endsWith("\n")) ? [...kids, BREAK] : kids;
  }
  const kids = wrap(isPage ? one.runs : firm(one), 0);
  // An empty line has no height without one, and a last line break shows nothing.
  const needsBreak = isPage ? sizeOf(one) === 0 || textOf(one).endsWith("\n") : kids.length === 0 && !isList(one.kind);
  return needsBreak ? [...kids, BREAK] : kids;
}

/** What was made of a block before, to keep and for the page: only one that has changed is made again. */
const made = [new WeakMap<Block, El>(), new WeakMap<Block, El>()];

/** A block as an element, without the lists in it. */
export function twigOf(one: Block, isPage: boolean): El {
  const kept = made[Number(isPage)];
  const found = kept.get(one);
  if (found) return found;
  const inside = makeInside(one, isPage);
  // An empty heading would be one to those who go from heading to heading.
  const isBare = !isPage && (one.kind === "h2" || one.kind === "h3") && textOf(one).trim() === "";
  const twig = {
    tag: isBare ? "p" : NAMES[one.kind],
    kids: one.kind === "code" ? [{ tag: "code", kids: inside }] : inside,
  };
  kept.set(one, twig);
  return twig;
}

/** `isPage`: with what an editable page needs besides. */
export function treeOf(doc: Doc, isPage = false): El[] {
  const out: El[] = [];
  /** The lists that are open now, the outermost first. */
  const open: { kind: Kind; items: El[] }[] = [];
  let quotes: El[] | null = null;
  for (const one of doc) {
    const twig = twigOf(one, isPage);
    if (!isList(one.kind)) open.length = 0;
    if (one.kind !== "quote") quotes = null;
    if (isList(one.kind)) {
      open.length = Math.min(open.length, one.depth + 1);
      if (open[one.depth]?.kind !== one.kind) {
        open.length = one.depth;
        const items: El[] = [];
        const list = { tag: one.kind, kids: items };
        const around = open.at(-1)?.items;
        // The item itself is kept, so one with a list in it is another.
        const last = around?.pop();
        if (around && last) around.push({ ...last, kids: [...last.kids, list] });
        else out.push(list);
        open.push({ kind: one.kind, items });
      }
      open[one.depth].items.push(twig);
    } else if (one.kind === "quote") {
      if (!quotes) out.push({ tag: "blockquote", kids: (quotes = []) });
      quotes.push(twig);
    } else out.push(twig);
  }
  return out;
}

const escape = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\u00a0", "&nbsp;");

const written = new WeakMap<El, string>();
function elementOf(twig: El): string {
  const { tag, href, kids } = twig;
  if (tag === "br") return "<br>";
  const address = href === undefined ? "" : ` href="${escape(href).replaceAll('"', "&quot;")}"`;
  const html = written.get(twig) ?? `<${tag}${address}>${htmlOf(kids)}</${tag}>`;
  written.set(twig, html);
  return html;
}
export const htmlOf = (twigs: readonly Twig[]): string =>
  twigs.map((twig) => (typeof twig === "string" ? escape(twig) : elementOf(twig))).join("");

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
