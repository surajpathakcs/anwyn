import { match, type Add } from "./tokens";

// One pass: comments, strings, numbers, words and the signs between them.
const TOKEN =
  /(\/\/[^\n]*|\/\*[^]*?(?:\*\/|$))|("[^"\\\n]*(?:\\.[^"\\\n]*)*"?)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}[\],:])/g;
const COLON = /\s*:/y;

export function json(text: string, add: Add): void {
  for (const found of text.matchAll(TOKEN)) {
    const [all, comment, string, number, keyword] = found;
    const end = found.index + all.length;
    add(
      found.index,
      end,
      comment
        ? "comment"
        : string
          ? match(COLON, text, end)
            ? "property"
            : "string"
          : number
            ? "number"
            : keyword
              ? "keyword"
              : "punctuation",
    );
  }
}
