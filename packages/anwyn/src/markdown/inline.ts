// Reads what's inside a paragraph, by CommonMark's rules, with GitHub's addresses and struck out words.
import { safeAddress } from "./address";

export type Inline =
  | string
  | { t: "em" | "strong" | "del"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "a"; href: string; title?: string; c: Inline[] }
  | { t: "img"; src: string; alt: string; title?: string }
  | { t: "br" };

export interface Target {
  href: string;
  title?: string;
}
/** Addresses given apart from their links, by name. */
export type Targets = ReadonlyMap<string, Target>;
export const nameOf = (label: string): string => label.trim().replace(/\s+/g, " ").toLowerCase();

/** A run of * _ or ~ that may open, close, or both. */
interface Run {
  mark: "*" | "_" | "~";
  left: number;
  size: number;
  opens: boolean;
  closes: boolean;
}
interface Bracket {
  bracket: "[" | "![";
  /** Where its words start, in the source. */
  from: number;
}
type Item = Inline | Run | Bracket;
const isRun = (item: Item | undefined): item is Run => typeof item === "object" && "mark" in item;
const isBracket = (item: Item | undefined): item is Bracket => typeof item === "object" && "bracket" in item;

const PLAIN = /[^\\`*_~[\]!<&\nhwHW]+|[hwHW]/y;
const TICKS = /`+/y;
const RUN = /\*+|_+|~+/y;
const ANGLED = /<([a-z][a-z\d+.-]{1,31}:[^\s<>]*|[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)>/iy;
const BARE = /(?:https?:\/\/|www\.)[^\s<]+/iy;
const BREAK = /<br\s*\/?>/iy;
const COMMENT = /<!--[^]*?(?:-->|$)/y;
const ENTITY = /&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w+));/iy;
const TO =
  /\(\s*(?:<([^<>\n]*)>|((?:[^\s()\\]|\\[^]|\((?:[^\s()\\]|\\[^])*\))*))(?:\s+("(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'))?\s*\)/y;
const NAMED = /\[([^[\]]*)\]/y;
const ESCAPED = /\\([!-/:-@[-`{-~])/g;
const NAMES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  copy: "©",
  reg: "®",
  trade: "™",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  times: "×",
  deg: "°",
  euro: "€",
  pound: "£",
  rarr: "→",
  larr: "←",
};

const find = (pattern: RegExp, text: string, at: number): RegExpExecArray | null => {
  pattern.lastIndex = at;
  return pattern.exec(text);
};
const isSpace = (char: string): boolean => char === "" || /\s/.test(char);
const isSign = (char: string): boolean => /[\p{P}\p{S}]/u.test(char);
const plainOf = (list: readonly Inline[]): string =>
  list
    .map((x) =>
      typeof x === "string" ? x : "c" in x ? plainOf(x.c) : x.t === "code" ? x.v : x.t === "img" ? x.alt : " ",
    )
    .join("");

function character(found: RegExpExecArray): string {
  const [all, ten, sixteen, name] = found;
  if (name) return Object.hasOwn(NAMES, name) ? NAMES[name] : all;
  const code = ten ? parseInt(ten, 10) : parseInt(sixteen, 16);
  return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code < 0xe000) ? String.fromCodePoint(code) : "\ufffd";
}

/** Joins neighbouring words, and puts marks that turned out to be only marks back among them. */
function settle(items: readonly Item[]): Inline[] {
  const out: Inline[] = [];
  for (const item of items) {
    const now = isRun(item) ? item.mark.repeat(item.left) : isBracket(item) ? item.bracket : item;
    if (now === "") continue;
    const last = out.at(-1);
    if (typeof now === "string" && typeof last === "string") out[out.length - 1] = last + now;
    else out.push(now);
  }
  return out;
}

/** Pairs the marks up. `live`: one whose partner hasn't come yet reaches to the end. */
function pair(items: Item[], live: boolean): Inline[] {
  for (let at = 0; at < items.length; at++) {
    const close = items[at];
    if (!isRun(close) || !close.closes) continue;
    while (close.left > 0) {
      let from = at - 1;
      for (; from >= 0; from--) {
        const open = items[from];
        if (!isRun(open) || open.mark !== close.mark || !open.opens || open.left === 0) continue;
        if (close.mark === "~" && open.left !== close.left) continue;
        // CommonMark's rule of three: "*a**b*" isn't "a" and "b" in one pair.
        const both = open.closes || close.opens;
        if (both && (open.size + close.size) % 3 === 0 && (open.size % 3 !== 0 || close.size % 3 !== 0)) continue;
        break;
      }
      const open = items[from];
      if (from < 0 || !isRun(open)) break;
      const taken = close.mark === "~" ? close.left : open.left >= 2 && close.left >= 2 ? 2 : 1;
      const t = close.mark === "~" ? "del" : taken === 2 ? "strong" : "em";
      open.left -= taken;
      close.left -= taken;
      items.splice(from + 1, at - from - 1, { t, c: settle(items.slice(from + 1, at)) });
      at = from + 2;
    }
  }
  if (live)
    for (let from = items.length - 1; from >= 0; from--) {
      const open = items[from];
      if (!isRun(open) || !open.opens || open.left === 0) continue;
      // A closer already stands after it: these marks are only marks.
      const inside = items.slice(from + 1);
      if (inside.length === 0) continue;
      let c = settle(inside);
      if (open.mark === "~") c = open.left === 2 ? [{ t: "del", c }] : ["~", ...c];
      else for (let left = Math.min(3, open.left); left > 0; left -= 2) c = [{ t: left >= 2 ? "strong" : "em", c }];
      items.splice(from, items.length - from, ...c);
    }
  return settle(items);
}

/** The words of a paragraph with what's in them. `live`: it's the end of a text that is still being written. */
export function readInline(source: string, targets: Targets = new Map(), live = false): Inline[] {
  // The mark that has only just begun says nothing yet.
  const text = live ? source.replace(/(?:[*_~`]+|!?\[|!|\\|&#?\w{0,8}|<[^<>\s]{0,3})$/, "") : source;
  const items: Item[] = [];
  const brackets: number[] = [];
  let i = 0;
  const words = (part: string, end: number): void => {
    items.push(part);
    i = end;
  };

  while (i < text.length) {
    const char = text[i];
    const plain = find(PLAIN, text, i)?.[0];
    if (plain && !/[hw]/i.test(char)) {
      words(plain, i + plain.length);
    } else if (/[hw]/i.test(char)) {
      const before = text[i - 1] ?? "";
      const bare = before === "" || /[\s*_~(]/.test(before) ? find(BARE, text, i)?.[0] : undefined;
      if (!bare) {
        words(char, i + 1);
        continue;
      }
      // What closes a sentence isn't part of the address in it.
      let end = bare.replace(/(?:[?!.,:;*_~'"]|&\w+;)+$/, "");
      while (end.endsWith(")") && end.split(")").length > end.split("(").length)
        end = end.slice(0, -1).replace(/[?!.,:;*_~'"]+$/, "");
      const href = safeAddress(end.startsWith("www.") ? `https://${end}` : end);
      // Half an address leads somewhere else.
      if (href && !(live && i + bare.length === text.length)) items.push({ t: "a", href, c: [end] });
      else items.push(end);
      i += end.length;
    } else if (char === "\n") {
      const last = items.at(-1);
      if (typeof last === "string") {
        items[items.length - 1] = last.replace(/ +$/, "");
        items.push(/ {2,}$/.test(last) ? { t: "br" } : "\n");
      } else items.push("\n");
      i++;
      while (text[i] === " ") i++;
    } else if (char === "\\") {
      const next = text[i + 1] ?? "";
      if (next === "\n") {
        items.push({ t: "br" });
        i += 2;
      } else words(/[!-/:-@[-`{-~]/.test(next) ? next : "\\", /[!-/:-@[-`{-~]/.test(next) ? i + 2 : i + 1);
    } else if (char === "`") {
      const ticks = find(TICKS, text, i)?.[0] ?? "`";
      const start = i + ticks.length;
      let end = start;
      for (;;) {
        end = text.indexOf(ticks, end);
        if (end < 0) break;
        const run = find(TICKS, text, end)?.[0].length ?? ticks.length;
        if (run === ticks.length) break;
        end += run;
      }
      if (end < 0 && !live) {
        words(ticks, start);
        continue;
      }
      const inside = text.slice(start, end < 0 ? undefined : end).replaceAll("\n", " ");
      items.push({ t: "code", v: /^ .*[^ ].* $/.test(inside) ? inside.slice(1, -1) : inside });
      i = end < 0 ? text.length : end + ticks.length;
    } else if (char === "<") {
      const angled = find(ANGLED, text, i);
      const skipped = find(COMMENT, text, i)?.[0];
      const broken = find(BREAK, text, i)?.[0];
      if (angled) {
        const href = safeAddress(/^[a-z][a-z\d+.-]+:/i.test(angled[1]) ? angled[1] : `mailto:${angled[1]}`);
        items.push(href ? { t: "a", href, c: [angled[1]] } : angled[1]);
        i += angled[0].length;
      } else if (skipped) i += skipped.length;
      else if (broken) {
        items.push({ t: "br" });
        i += broken.length;
      } else words("<", i + 1);
    } else if (char === "&") {
      const found = find(ENTITY, text, i);
      words(found ? character(found) : "&", i + (found?.[0].length ?? 1));
    } else if (char === "[" || (char === "!" && text[i + 1] === "[")) {
      const bracket = char === "[" ? "[" : "![";
      i += bracket.length;
      brackets.push(items.length);
      items.push({ bracket, from: i });
    } else if (char === "]") {
      const at = brackets.pop();
      const open = at === undefined ? undefined : items[at];
      i++;
      if (at === undefined || !isBracket(open)) {
        items.push("]");
        continue;
      }
      const label = text.slice(open.from, i - 1);
      const to: (string | undefined)[] | null = find(TO, text, i);
      const named = to ? null : find(NAMED, text, i);
      const known = to ? undefined : targets.get(nameOf(named?.[1] === "" ? label : (named?.[1] ?? label)));
      const bare = (part: string): string => part.replace(ESCAPED, "$1");
      const target: Target | undefined = to
        ? { href: bare(to[1] ?? to[2] ?? ""), title: to[3] ? bare(to[3].slice(1, -1)) : undefined }
        : known;
      const half = live && !to && text[i] === "(" && !/\)|\n/.test(text.slice(i));
      if (!target && !half) {
        items.push("]");
        continue;
      }
      const c = pair(items.splice(at).slice(1), false);
      i += (to ?? named)?.[0]?.length ?? 0;
      if (half) i = text.length;
      const href = target ? safeAddress(target.href) : null;
      const title = target?.title === undefined ? undefined : { title: target.title };
      if (open.bracket === "![") {
        if (!half) items.push(href ? { t: "img", src: href, alt: plainOf(c), ...title } : plainOf(c));
      } else {
        if (href) items.push({ t: "a", href, c, ...title });
        else items.push(...c);
        // A link holds no other link.
        for (const each of brackets) if (isBracket(items[each]) && items[each].bracket === "[") items[each] = "[";
        brackets.splice(0, brackets.length, ...brackets.filter((each) => isBracket(items[each])));
      }
    } else {
      const run = find(RUN, text, i)?.[0];
      if (!run) {
        words(char, i + 1);
        continue;
      }
      const before = text[i - 1] ?? "";
      const after = text[i + run.length] ?? "";
      const left = !isSpace(after) && (!isSign(after) || isSpace(before) || isSign(before));
      const right = !isSpace(before) && (!isSign(before) || isSpace(after) || isSign(after));
      const mark = char as Run["mark"];
      const inWord = mark === "_";
      if (mark === "~" && run.length > 2) words(run, i + run.length);
      else {
        items.push({
          mark,
          left: run.length,
          size: run.length,
          opens: left && (!inWord || !right || isSign(before)),
          closes: right && (!inWord || !left || isSign(after)),
        });
        i += run.length;
      }
    }
  }
  if (live) {
    // A link or picture whose words are still coming: the words are shown, a picture waits.
    for (const at of brackets.reverse()) {
      const open = items[at];
      if (!isBracket(open)) continue;
      if (open.bracket === "![") items.splice(at);
      else if (!text.slice(open.from).includes("]")) items[at] = "";
    }
  }
  return pair(items, live);
}
