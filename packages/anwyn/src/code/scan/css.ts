import { match, type Add, SPACE, BLOCK_COMMENT, LINE_COMMENT, QUOTED } from "./tokens";

const STATEMENT = /[^{};]*/y;
const AT_RULE = /@[\w-]*|!\s{0,8}important/y;
const URL_OPEN = /url\(/iy;
const URL_BODY = /[^"')\s][^)\n]*/y;
const HEX = /#[\da-fA-F]{3,8}(?![\w-])/y;
const NUMBER = /[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?(?:%|[a-z]+)?/iy;
const SELECTOR = /[.#%]?(?:[A-Za-z_-]|\\.|[^\0-\x7f])(?:[\w-]|\\.|[^\0-\x7f])*/y;
const WORD = /(?:[\w-]|\\.|[^\0-\x7f])+/y;
const PUNCTUATION = /[{}()[\];:,.>+~*=/&|^$#!@%?<-]/y;

export function css(text: string, add: Add): void {
  let i = 0;
  // What the current statement is, known from its first character on.
  let part: "start" | "selector" | "name" | "value" = "start";

  const eat = (pattern: RegExp, kind?: Parameters<Add>[2]): boolean => {
    const found = match(pattern, text, i);
    if (!found) return false;
    add(i, i + found.length, kind);
    i += found.length;
    return true;
  };

  while (i < text.length) {
    if (eat(SPACE) || eat(BLOCK_COMMENT, "comment")) continue;
    if (part === "start") {
      if (eat(LINE_COMMENT, "comment")) continue;
      // What ends the statement says what it is: a `{` makes it a selector.
      const end = i + (match(STATEMENT, text, i)?.length ?? 0);
      part = text[i] === "@" ? "value" : text[end] === "{" ? "selector" : "name";
    }
    const char = text[i] ?? "";
    if (eat(QUOTED, "string") || eat(AT_RULE, "keyword")) continue;
    if (match(URL_OPEN, text, i)) {
      add(i, i + 3, "function");
      add(i + 3, (i += 4), "punctuation");
      eat(SPACE);
      eat(URL_BODY, "string");
    } else if (part === "value" && eat(HEX, "number")) continue;
    else if (eat(NUMBER, "number")) continue;
    else if (text.startsWith("--", i)) eat(WORD, "property");
    else if (part === "selector" && eat(SELECTOR, "tag")) continue;
    else if (part === "name" && eat(WORD, "property")) continue;
    else if (match(WORD, text, i)) {
      const end = i + (match(WORD, text, i)?.length ?? 0);
      eat(WORD, text[end] === "(" ? "function" : undefined);
    } else {
      if (!eat(PUNCTUATION, "punctuation")) add(i, ++i);
      if (char === "{" || char === "}" || char === ";") part = "start";
      else if (char === ":" && part === "name") part = "value";
    }
  }
}
