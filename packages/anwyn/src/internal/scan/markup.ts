import { css } from "./css";
import { script } from "./script";
import { match, within, type Add, type Scanner, SPACE } from "./tokens";

const COMMENT = /<!--[^]*?(?:-->|$)/y;
const DECLARATION = /<[!?][^>]*>?/y;
const OPEN = /<\/?(?=[A-Za-z])/y;
const TAG_NAME = /[^\s/>"'<=]+/y;
const VALUE = /"[^"]*"?|'[^']*'?|[^\s>"'<]+/y;
const ATTRIBUTE = /[^\s/>="'<]+/y;

const inScript: Scanner = (text, add) => script(text, add, false);

export function markup(text: string, add: Add): void {
  let i = 0;
  const eat = (pattern: RegExp, kind?: Parameters<Add>[2]): string | undefined => {
    const found = match(pattern, text, i);
    if (found) add(i, (i += found.length), kind);
    return found;
  };

  while (i < text.length) {
    if (eat(COMMENT, "comment") || eat(DECLARATION, "keyword")) continue;
    const open = eat(OPEN, "punctuation");
    if (!open) {
      const next = text.indexOf("<", i + 1);
      i = next < 0 ? text.length : next;
      continue;
    }
    const name = eat(TAG_NAME, "tag")?.toLowerCase();
    let value = false;
    let closed = false;
    while (i < text.length && text[i] !== "<") {
      if (eat(SPACE)) continue;
      const char = text[i];
      if (char === ">" || text.startsWith("/>", i)) {
        closed = char === ">";
        add(i, (i += closed ? 1 : 2), "punctuation");
        break;
      }
      if (value && eat(VALUE, "string")) value = false;
      else if (char === "=" || char === "/") {
        value = char === "=";
        add(i, ++i, "punctuation");
      } else if (!eat(ATTRIBUTE, "property") && !eat(VALUE, "string")) i++;
    }

    // What's inside <script> and <style> is another language until its closing tag.
    if (!closed || open !== "<" || (name !== "script" && name !== "style")) continue;
    const closing = name === "script" ? /<\/script/gi : /<\/style/gi;
    closing.lastIndex = i;
    const end = closing.exec(text)?.index ?? text.length;
    within(name === "script" ? inScript : css, text, i, end, add);
    i = end;
  }
}
