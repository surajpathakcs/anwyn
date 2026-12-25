// HTML and plain text, read as a document.
import type { Allowed } from "./allow";
import { PLAIN, block, clean, tidy, type Doc } from "./model";
import { sieve } from "./sieve";
import { readTokens, type Raw } from "./tokens";

/** What the page's own classes say of a node. The fields of a form hide its properties: <input name="childNodes"> does. */
const ask = <T extends Node, K extends keyof T>(type: { prototype: T }, name: K, node: Node): T[K] =>
  Reflect.get(type.prototype, name, node);

/** An element of the page, as the sieve asks for it. */
export const rawOf = (el: Node): Raw => ({
  tag: ask(Element, "localName", el).toLowerCase(),
  attr: (name) => Element.prototype.getAttribute.call(el, name),
  kids: kidsOf(el),
});
const kidsOf = (el: Node): Iterable<Raw | string> => ({
  *[Symbol.iterator]() {
    for (const node of ask(Node, "childNodes", el)) {
      const type = ask(Node, "nodeType", node);
      if (type === 3) yield node.nodeValue ?? "";
      else if (type === 1) yield rawOf(node);
    }
  },
});

export function read(html: string, allow: Allowed): Doc {
  try {
    if (typeof DOMParser !== "undefined") {
      // In a document of its own, where nothing runs and nothing is fetched.
      const page = new DOMParser().parseFromString(html, "text/html");
      return sieve(rawOf(ask(Document, "body", page)), allow);
    }
  } catch {
    // A page with a policy of trusted types forbids it.
  }
  return sieve(readTokens(html), allow);
}

export const readText = (text: string): Doc =>
  tidy(
    clean(text)
      .replace(/\n$/, "")
      .split("\n")
      .map((line) => block("p", line ? [{ ...PLAIN, text: line }] : [])),
  );
