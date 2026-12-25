// Draws the text in the page. No React.
import { known, type Known } from "./known";
import type { Doc } from "./model";
import { treeOf, type Twig } from "./tree";

type Drawn = Known["drawn"];

function make(twig: Twig): Node {
  if (typeof twig === "string") return document.createTextNode(twig);
  const el = document.createElement(twig.tag);
  if (twig.href !== undefined) el.setAttribute("href", twig.href);
  for (const kid of twig.kids) el.append(make(kid));
  return el;
}

const isKin = (node: Node, twig: Twig): boolean =>
  typeof twig === "string" ? node.nodeType === 3 : node instanceof Element && node.localName === twig.tag;

function isDrawn(node: Node, twig: Twig, drawn: Drawn): boolean {
  if (typeof twig === "string") return node.nodeType === 3 && node.nodeValue === twig;
  if (drawn.get(node) === twig) return true;
  if (!(node instanceof Element) || node.localName !== twig.tag) return false;
  if (node.getAttribute("href") !== (twig.href ?? null)) return false;
  const { childNodes } = node;
  if (childNodes.length !== twig.kids.length) return false;
  if (!twig.kids.every((kid, i) => isDrawn(childNodes[i], kid, drawn))) return false;
  drawn.set(node, twig);
  return true;
}

function write(node: Text, text: string): void {
  const { data } = node;
  let from = 0;
  const most = Math.min(data.length, text.length);
  while (from < most && data[from] === text[from]) from++;
  let end = 0;
  while (end < most - from && data[data.length - 1 - end] === text[text.length - 1 - end]) end++;
  node.replaceData(from, data.length - end - from, text.slice(from, text.length - end));
}

/** Makes what's there into what should be, and leaves alone all that's right already: the caret and the speller hold on. */
function patch(parent: Element, twigs: readonly Twig[], drawn: Drawn): void {
  const kids = [...parent.childNodes];
  const most = Math.min(kids.length, twigs.length);
  let from = 0;
  while (from < most && isDrawn(kids[from], twigs[from], drawn)) from++;
  let end = 0;
  while (end < most - from && isDrawn(kids[kids.length - 1 - end], twigs[twigs.length - 1 - end], drawn)) end++;
  const old = kids.slice(from, kids.length - end);
  const wanted = twigs.slice(from, twigs.length - end);
  const next = kids.at(kids.length - end) ?? null;
  wanted.forEach((twig, i) => {
    const node = old.at(i);
    if (!node) parent.insertBefore(make(twig), end > 0 ? next : null);
    else if (!isKin(node, twig)) parent.replaceChild(make(twig), node);
    else if (typeof twig === "string") {
      if (node.nodeValue !== twig) write(node as Text, twig);
    } else {
      const el = node as Element;
      if (twig.href === undefined) el.removeAttribute("href");
      else if (el.getAttribute("href") !== twig.href) el.setAttribute("href", twig.href);
      patch(el, twig.kids, drawn);
    }
  });
  for (const node of old.slice(wanted.length)) node.remove();
}

/** The page is compared with the text wherever anyone has been at it, so whatever they did is put right too. */
export function draw(root: Element, doc: Doc): void {
  const { shown, drawn } = known(root);
  if (shown === doc) return;
  patch(root, treeOf(doc, true), drawn);
  known(root).shown = doc;
}
