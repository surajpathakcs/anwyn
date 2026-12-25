// The text in the page: drawing it, and saying which place in it is which in the model. No React.
import type { Doc, Point, Selection } from "./model";
import { treeOf, type Twig } from "./tree";

const BLOCKS = "p, h2, h3, li, pre";

function make(twig: Twig): Node {
  if (typeof twig === "string") return document.createTextNode(twig);
  const el = document.createElement(twig.tag);
  if (twig.href !== undefined) el.setAttribute("href", twig.href);
  el.append(...twig.kids.map(make));
  return el;
}

const isKin = (node: Node, twig: Twig): boolean =>
  typeof twig === "string" ? node.nodeType === 3 : node instanceof Element && node.localName === twig.tag;

function isDrawn(node: Node, twig: Twig): boolean {
  if (typeof twig === "string") return node.nodeType === 3 && node.nodeValue === twig;
  if (!(node instanceof Element) || node.localName !== twig.tag) return false;
  if (node.getAttribute("href") !== (twig.href ?? null)) return false;
  const { childNodes } = node;
  return childNodes.length === twig.kids.length && twig.kids.every((kid, i) => isDrawn(childNodes[i], kid));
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
function patch(parent: Element, twigs: readonly Twig[]): void {
  const kids = [...parent.childNodes];
  const most = Math.min(kids.length, twigs.length);
  let from = 0;
  while (from < most && isDrawn(kids[from], twigs[from])) from++;
  let end = 0;
  while (end < most - from && isDrawn(kids[kids.length - 1 - end], twigs[twigs.length - 1 - end])) end++;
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
      patch(el, twig.kids);
    }
  });
  for (const node of old.slice(wanted.length)) node.remove();
}

/** The page is compared, not remembered, so whatever else has been at it is put right too. */
export const draw = (root: Element, doc: Doc): void => patch(root, treeOf(doc, true));

type Leaf = Text | HTMLBRElement;

/** The letters and line breaks of one block, without those of the lists in it. */
function leavesOf(el: Node, out: Leaf[] = []): Leaf[] {
  for (const node of el.childNodes) {
    if (node.nodeType === 3) {
      if ((node as Text).data !== "") out.push(node as Text);
    } else if (node instanceof HTMLBRElement) out.push(node);
    else if (!(node instanceof Element && /^[uo]l$/.test(node.localName))) leavesOf(node, out);
  }
  return out;
}

/** The last break only holds the line open. */
const isHolder = (leaf: Leaf, leaves: readonly Leaf[]): boolean => leaf.nodeType !== 3 && leaf === leaves.at(-1);
const lettersOf = (leaf: Leaf, leaves: readonly Leaf[]): string =>
  leaf.nodeType === 3 ? (leaf as Text).data : isHolder(leaf, leaves) ? "" : "\n";
const textIn = (leaves: readonly Leaf[]): string => leaves.map((leaf) => lettersOf(leaf, leaves)).join("");

const blocksIn = (root: Element): Element[] => [...root.querySelectorAll(BLOCKS)];

/** What's written in each block. Null if the page has text in places where there should be none. */
export function linesIn(root: Element): string[] | null {
  const lines = blocksIn(root).map((el) => textIn(leavesOf(el)));
  const seen = lines.reduce((sum, line) => sum + line.replaceAll("\n", "").length, 0);
  return seen === root.textContent.replaceAll("\n", "").length ? lines : null;
}

export function pointOf(root: Element, node: Node, offset: number): Point {
  const blocks = blocksIn(root);
  const next = node.nodeType === 3 ? null : (node.childNodes[offset] as Node | undefined);
  const isPast = (other: Node): boolean => {
    if (next) return (next.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
    return node.contains(other) || (node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
  };
  const own = (node instanceof Element ? node : node.parentElement)?.closest(BLOCKS);
  const index = own && root.contains(own) ? blocks.indexOf(own) : -1;
  if (index === -1) {
    // Between blocks: the start of the next one, or the end of the last.
    const found = next ? blocks.findIndex((el) => !isPast(el)) : -1;
    if (found !== -1) return { block: found, at: 0 };
    const last = blocks.findLastIndex(isPast);
    return last === -1 ? { block: 0, at: 0 } : { block: last, at: textIn(leavesOf(blocks[last])).length };
  }
  let at = 0;
  const leaves = leavesOf(blocks[index]);
  for (const leaf of leaves) {
    if (leaf === node) return { block: index, at: at + offset };
    if (!isPast(leaf)) break;
    at += lettersOf(leaf, leaves).length;
  }
  return { block: index, at };
}

const beside = (node: Node): { node: Node; offset: number } => {
  const parent = node.parentNode ?? node;
  return { node: parent, offset: [...parent.childNodes].indexOf(node as ChildNode) };
};

export function spotOf(root: Element, { block: index, at }: Point): { node: Node; offset: number } {
  const el = blocksIn(root).at(index) ?? root;
  const leaves = leavesOf(el);
  let left = at;
  for (const leaf of leaves) {
    if (leaf.nodeType === 3) {
      const { length } = leaf as Text;
      if (left <= length) return { node: leaf, offset: left };
      left -= length;
    } else {
      if (left === 0 || isHolder(leaf, leaves)) return beside(leaf);
      left--;
    }
  }
  return { node: el, offset: 0 };
}

export function selectionIn(root: Element): Selection | null {
  const sel = document.getSelection();
  if (!sel?.anchorNode || !sel.focusNode || !root.contains(sel.anchorNode) || !root.contains(sel.focusNode))
    return null;
  const anchor = pointOf(root, sel.anchorNode, sel.anchorOffset);
  return { anchor, focus: sel.isCollapsed ? anchor : pointOf(root, sel.focusNode, sel.focusOffset) };
}

export function select(root: Element, { anchor, focus }: Selection): void {
  const sel = document.getSelection();
  const [a, b] = [spotOf(root, anchor), spotOf(root, focus)];
  if (!sel) return;
  const isThere =
    sel.anchorNode === a.node &&
    sel.anchorOffset === a.offset &&
    sel.focusNode === b.node &&
    sel.focusOffset === b.offset;
  if (!isThere) sel.setBaseAndExtent(a.node, a.offset, b.node, b.offset);
}

export function rangeOf(root: Element, from: Point, to: Point): Range {
  const range = document.createRange();
  const [a, b] = [spotOf(root, from), spotOf(root, to)];
  range.setStart(a.node, a.offset);
  range.setEnd(b.node, b.offset);
  return range;
}

/** Where a place is on the screen. */
export function boxAt(root: Element, point: Point): DOMRect {
  const { node, offset } = spotOf(root, point);
  const child = node.childNodes[offset] as Node | undefined;
  if (child instanceof Element) return child.getBoundingClientRect();
  const range = document.createRange();
  range.setStart(node, offset);
  // At the start of a wrapped line there are two: the end of the line before comes first.
  const boxes = [...range.getClientRects()];
  return (
    boxes.at(-1) ?? (node.nodeType === 3 ? (node.parentElement ?? root) : (node as Element)).getBoundingClientRect()
  );
}
