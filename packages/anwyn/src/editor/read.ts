// HTML and plain text, read as a document.
import type { Allowed } from "./allow";
import { PLAIN, block, tidy, type Doc } from "./model";
import { sieve } from "./sieve";
import { readTokens, type Raw } from "./tokens";

/** An element of the page, as the sieve asks for it. */
export const rawOf = (el: Element): Raw => ({
  tag: el.localName.toLowerCase(),
  attr: (name) => el.getAttribute(name),
  kids: kidsOf(el),
});
const kidsOf = (el: Element): Iterable<Raw | string> => ({
  *[Symbol.iterator]() {
    for (const node of el.childNodes) {
      if (node.nodeType === 3) yield node.nodeValue ?? "";
      else if (node.nodeType === 1) yield rawOf(node as Element);
    }
  },
});

/** In a document of its own, where nothing runs and nothing is fetched. */
function parse(html: string): Raw {
  try {
    if (typeof DOMParser !== "undefined") return rawOf(new DOMParser().parseFromString(html, "text/html").body);
  } catch {
    // A page with a policy of trusted types forbids it.
  }
  return readTokens(html);
}

export const read = (html: string, allow: Allowed): Doc => sieve(parse(html), allow);

export const readText = (text: string): Doc =>
  tidy(
    text
      .replace(/\r\n?/g, "\n")
      .replace(/\n$/, "")
      // eslint-disable-next-line no-control-regex -- it is these that have to go
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufeff]/g, "")
      .split("\n")
      .map((line) => block("p", line ? [{ ...PLAIN, text: line }] : [])),
  );
