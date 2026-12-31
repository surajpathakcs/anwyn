// Languages alike enough to share one scanner: comments, strings, numbers, keywords and calls.
import { BLOCK_COMMENT, LINE_COMMENT, QUOTED, SPACE, match, type Scanner } from "./tokens";

interface Shape {
  comments: readonly RegExp[];
  strings: readonly RegExp[];
  keywords: string;
  /** Whether keywords count in capitals too. */
  anyCase?: boolean;
}

const HASH = /#[^\n]*/y;
const NUMBER = /(?:0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)\w*/y;
const WORD = /[\p{L}_$][\p{L}\p{N}_$]*/uy;
const CALL = /\s*\(/y;
const SIGN = /[^\s\p{L}\p{N}_$"'`]/uy;

function like({ comments, strings, keywords, anyCase = false }: Shape): Scanner {
  const words = new Set(keywords.split(" "));
  return (text, add) => {
    for (let i = 0; i < text.length;) {
      const space = match(SPACE, text, i);
      if (space) {
        i += space.length;
        continue;
      }
      const find = (patterns: readonly RegExp[]): number => {
        for (const pattern of patterns) {
          const found = match(pattern, text, i);
          if (found) return i + found.length;
        }
        return i;
      };
      let end = find(comments);
      if (end > i) add(i, end, "comment");
      else if ((end = find(strings)) > i) add(i, end, "string");
      else if ((end = find([NUMBER])) > i) add(i, end, "number");
      else if ((end = find([WORD])) > i) {
        const word = text.slice(i, end);
        if (words.has(anyCase ? word.toLowerCase() : word)) add(i, end, "keyword");
        else if (match(CALL, text, end) !== undefined) add(i, end, "function");
      } else if ((end = find([SIGN])) > i) add(i, end, "punctuation");
      else end = i + 1;
      i = end;
    }
  };
}

const SLASHES = [LINE_COMMENT, BLOCK_COMMENT];

export const python = like({
  comments: [HASH],
  strings: [
    /[rbfuRBFU]{0,2}(?:"""[^]*?(?:"""|$)|'''[^]*?(?:'''|$))/y,
    /[rbfuRBFU]{0,2}(?:"[^"\\\n]*(?:\\[^][^"\\\n]*)*"?|'[^'\\\n]*(?:\\[^][^'\\\n]*)*'?)/y,
  ],
  keywords:
    "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda match case None nonlocal not or pass raise return True try while with yield",
});

export const sql = like({
  comments: [/--[^\n]*/y, BLOCK_COMMENT],
  strings: [/'[^']*(?:''[^']*)*'?/y, /"[^"\n]*"?|`[^`\n]*`?/y],
  keywords:
    "select from where and or not in is null as on join left right inner outer full cross group by order having limit offset insert into values update set delete create table index view alter drop add column primary key foreign references unique default constraint distinct union all case when then else end asc desc with exists between like ilike returning begin commit rollback true false if over partition",
  anyCase: true,
});

export const go = like({
  comments: SLASHES,
  strings: [/`[^`]*`?/y, QUOTED],
  keywords:
    "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false",
});

export const rust = like({
  comments: SLASHES,
  // 'a is a lifetime and 'a' a character.
  strings: [/b?r?"[^"\\]*(?:\\[^][^"\\]*)*"?/y, /'(?:\\[^']{1,10}|[^'\\\n])'/y],
  keywords:
    "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while",
});

export const java = like({
  comments: SLASHES,
  strings: [/"""[^]*?(?:"""|$)/y, QUOTED],
  keywords:
    "abstract as async await boolean break byte case catch char class const continue default do double else enum extends false final finally float for foreach fun if implements import in instanceof int interface internal is long namespace new null object override package private protected public readonly record return sealed short static string super switch synchronized this throw throws true try using val var virtual void volatile when while yield",
});

export const c = like({
  comments: [...SLASHES, /#[^\n]*/y],
  strings: [QUOTED],
  keywords:
    "alignas auto bool break case catch char class const constexpr continue default delete do double else enum explicit extern false float for friend goto if inline int long mutable namespace new noexcept nullptr operator override private protected public register return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while",
});

// It looks only so far ahead, or a long line without a key would be read again from each of its words.
const KEY =
  /(?:"[^"\n]{0,200}"|'[^'\n]{0,200}'|(?:[^\s#:,[\]{}"'&*!|>?-]|-[^\s:#])[^\n:#,[\]{}]{0,120}?)(?=\s{0,8}(?::(?=\s|$)|=(?=\s)))/my;
const PLAIN = /[^\s#,[\]{}"'][^\n#,[\]{}]*/y;
const VALUE = /^(?:true|false|null|yes|no|on|off|~)$/;

/** YAML, and TOML near enough. */
export const yaml: Scanner = (text, add) => {
  let fresh = true; // only where a key may start
  for (let i = 0; i < text.length;) {
    const char = text[i];
    if (/\s/.test(char)) {
      if (char === "\n") fresh = true;
      i++;
      continue;
    }
    const take = (pattern: RegExp): string => match(pattern, text, i) ?? "";
    // A # inside a word is part of it.
    const comment = i === 0 || /\s/.test(text[i - 1]) ? take(HASH) : "";
    const key: string = fresh && !comment ? take(KEY) : "";
    const quoted: string = comment || key ? "" : take(QUOTED);
    const plain: string = comment || key || quoted || /[-?:=|>]/.test(char) ? "" : take(PLAIN).trimEnd();
    const found: string = comment || key || quoted || plain || char;
    if (comment) add(i, i + found.length, "comment");
    else if (key) add(i, i + found.length, "property");
    else if (quoted) add(i, i + found.length, "string");
    else if (plain && /^-?[\d.]+$/.test(plain)) add(i, i + found.length, "number");
    else if (plain && VALUE.test(plain)) add(i, i + found.length, "keyword");
    else if (!plain) add(i, i + 1, "punctuation");
    fresh = (fresh && /^[-?{]$/.test(found)) || /^[{,]$/.test(found);
    i += found.length;
  }
};
