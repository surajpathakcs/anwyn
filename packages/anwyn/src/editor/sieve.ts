// Lets through the few things a text may have, whatever it came from. It picks out what it knows and builds it anew,
// so nothing gets through by not being thought of. Pure.
import { safeAddress } from "./address";
import type { Allowed } from "./allow";
import { linesOf, type Piece } from "./lines";
import { DEEPEST, block, orderMarks, tidy, type Block, type Doc, type Kind, type Mark } from "./model";
import type { Raw } from "./tokens";
import { formOfWord, isGone, isRow, keepsSpaces, marksOfStyle } from "./word";

const set = (names: string): ReadonlySet<string> => new Set(names.split(" "));
const NEVER = set(
  "script style head title meta link base template noscript noembed noframes iframe frame frameset object embed applet " +
    "param svg math canvas audio video source track img picture map input textarea select option datalist xml dialog",
);
const BLOCKS = set(
  "p div section article header footer main aside nav address figure figcaption fieldset form legend dl dt dd details " +
    "summary hgroup center table caption thead tbody tfoot tr td th body html hr search menu dir",
);
const MARKS: Record<string, Mark | undefined> = {
  b: "bold",
  strong: "bold",
  i: "italic",
  em: "italic",
  u: "underline",
  ins: "underline",
  s: "strike",
  strike: "strike",
  del: "strike",
  code: "code",
  kbd: "code",
  samp: "code",
  tt: "code",
};
// eslint-disable-next-line no-control-regex -- it is these that have to go
const UNSEEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b\u2060\ufeff]/g;

interface Around {
  marks: readonly Mark[];
  link: string | null;
  /** What a block here is. */
  kind: Kind;
  depth: number;
  isPre: boolean;
  isHeading: boolean;
}
interface Open {
  kind: Kind;
  depth: number;
  pieces: Piece[];
  /** Holds what's in it in one block, with this where others would begin. */
  joint?: string;
  hasGap?: boolean;
  /** Nobody said that a block begins here. */
  isLoose?: boolean;
}

/** `asIs`: the page's own drawing, in which every space counts. */
export function sieve(root: Raw, allow: Allowed, asIs = false): Doc {
  const out: Block[] = [];
  let open: Open | null = null;

  const close = (): void => {
    if (!open) return;
    const { kind, depth, pieces, isLoose = false } = open;
    open = null;
    const may = allow.kind(kind) ? kind : "p";
    for (const runs of linesOf(pieces, { isCode: kind === "code", isLoose: isLoose && !asIs, asIs })) {
      out.push(block(may, runs, Math.min(depth, DEEPEST)));
    }
  };
  /** Where a block begins or ends. */
  const edge = (): void => {
    if (open?.joint === undefined) close();
    else open.hasGap = true;
  };
  const add = (piece: Piece): void => {
    if (!open) return;
    if (open.hasGap && open.pieces.length > 0)
      open.pieces.push({ ...piece, text: open.joint ?? "", isBreak: open.joint === "\n" });
    open.hasGap = false;
    open.pieces.push(piece);
  };

  const text = (own: string, around: Around): void => {
    const clean = own.replace(UNSEEN, "").replace(/\r\n?/g, "\n");
    if (clean === "") return;
    const { marks, link, isPre } = around;
    if (isPre) {
      open ??= { ...around, pieces: [], isLoose: true };
      add({ text: clean, marks, link, isFirm: true });
      return;
    }
    const isGap = !/[^\t\n ]/.test(clean);
    if (isGap && (!open || open.hasGap)) return;
    open ??= { ...around, pieces: [], isLoose: true };
    add({ text: clean.replace(/[\t\n ]+/g, " "), marks, link });
  };

  const walk = (raw: Raw, was: Around): void => {
    const { tag } = raw;
    const style = raw.attr("style") ?? "";
    if (NEVER.has(tag) || tag.startsWith("xml:") || isGone(style)) return;
    if (tag === "br") {
      if (raw.attr("class") === "Apple-interchange-newline") return;
      open ??= { ...was, pieces: [], isLoose: true };
      add({ text: "\n", marks: [], link: null, isBreak: true });
      return;
    }
    const around = { ...was, isPre: was.isPre || tag === "pre" || keepsSpaces(style) };
    const inside = (): void => {
      for (const kid of raw.kids)
        if (typeof kid === "string") text(kid, around);
        else walk(kid, around);
    };

    const styled = marksOfStyle(style);
    // Its heading makes it bold, and its link underlined.
    if (was.isHeading || /^h\d$/.test(tag)) delete styled.bold;
    if (was.link !== null || tag === "a") delete styled.underline;
    const marked = MARKS[tag];
    const marks = { ...(marked ? { [marked]: true } : null), ...styled } as Partial<Record<Mark, boolean>>;
    around.marks = orderMarks([
      ...was.marks.filter((mark) => marks[mark] !== false),
      ...(Object.keys(marks) as Mark[]).filter((mark) => marks[mark] && allow.mark(mark)),
    ]);

    if (tag === "a") {
      around.link = (allow.link ? safeAddress(raw.attr("href") ?? "") : null) ?? was.link;
      inside();
    } else if (tag === "ul" || tag === "ol") {
      close();
      Object.assign(around, { kind: tag, depth: was.kind === "ul" || was.kind === "ol" ? was.depth + 1 : 0 });
      inside();
      close();
    } else if (tag === "li") {
      close();
      if (was.kind !== "ol") around.kind = "ul";
      // Word on the web says how deep it is, and not by nesting.
      around.depth = Math.max(was.depth, Number(raw.attr("aria-level") ?? 1) - 1 || 0);
      open = { ...around, pieces: [], joint: "\n" };
      inside();
      close();
    } else if (/^h[1-6]$/.test(tag)) {
      edge();
      around.isHeading = true;
      open ??= { kind: tag === "h1" || tag === "h2" ? "h2" : "h3", depth: 0, pieces: [], joint: "\n" };
      inside();
      edgeOf(raw);
    } else if (tag === "pre") {
      edge();
      open ??= { kind: "code", depth: 0, pieces: [], joint: "\n" };
      inside();
      edgeOf(raw);
    } else if (tag === "blockquote") {
      edge();
      Object.assign(around, { kind: "quote", depth: 0 });
      inside();
      edge();
    } else if (tag === "tr" && !open && isRow(raw)) {
      open = { ...around, pieces: [], joint: " " };
      inside();
      close();
    } else if (tag === "p") {
      edge();
      const form = open ? null : formOfWord(raw);
      open ??= { ...around, ...form, pieces: [], isLoose: false };
      if (form?.kind === "h2") around.isHeading = true;
      inside();
      edge();
    } else if (BLOCKS.has(tag)) {
      edge();
      inside();
      edge();
    } else inside();
  };
  /** The end of a heading or of code: it closes, unless it was in something that holds it. */
  const edgeOf = ({ tag }: Raw): void => {
    const own = tag === "pre" ? "code" : tag === "h1" || tag === "h2" ? "h2" : "h3";
    if (open?.kind === own) close();
    else edge();
  };

  walk({ ...root, tag: "body" }, { marks: [], link: null, kind: "p", depth: 0, isPre: asIs, isHeading: false });
  close();
  return tidy(out);
}
