// Which place in the page is which in the text, and what's written there. No React.
import { BLOCKS, known, type Leaf } from "./known";
import { textOf, type Doc, type Point, type Selection } from "./model";
import { twigOf } from "./tree";

/** The last break only holds the line open. */
const isHolder = (leaf: Leaf, leaves: readonly Leaf[]): boolean => leaf.nodeType !== 3 && leaf === leaves.at(-1);
const lettersOf = (leaf: Leaf, leaves: readonly Leaf[]): string =>
  leaf.nodeType === 3 ? (leaf as Text).data : isHolder(leaf, leaves) ? "" : "\n";
const textIn = (leaves: readonly Leaf[]): string => leaves.map((leaf) => lettersOf(leaf, leaves)).join("");

/** What's written in each block, or null for one that is as it was drawn. Only null if text is where there should be none. */
export function linesIn(root: Element, doc: Doc): (string | null)[] | null {
  const page = known(root);
  const lines = page.blocks.map((el, i) =>
    i < doc.length && page.drawn.get(el) === twigOf(doc[i], true) ? null : textIn(page.leavesOf(el)),
  );
  if (page.isSound) return lines;
  const sizeOf = (text: string): number => text.replaceAll("\n", "").length;
  const seen = lines.reduce((sum, line, i) => sum + sizeOf(line ?? textOf(doc[i])), 0);
  page.isSound = seen === sizeOf(root.textContent);
  return page.isSound ? lines : null;
}

export function pointOf(root: Element, node: Node, offset: number): Point {
  const { blocks, leavesOf } = known(root);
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
  const leaves = leavesOf(blocks[index]);
  const found = leaves.indexOf(node as Leaf);
  // Halving what's left each time: to ask which of two is first takes longer the more there are.
  let [first, end] = found === -1 ? [0, leaves.length] : [found, found];
  while (first < end) {
    const middle = (first + end) >> 1;
    if (isPast(leaves[middle])) first = middle + 1;
    else end = middle;
  }
  let at = found === -1 ? 0 : offset;
  for (const leaf of leaves.slice(0, first)) at += lettersOf(leaf, leaves).length;
  return { block: index, at };
}

const beside = (node: Node): { node: Node; offset: number } => {
  const parent = node.parentNode ?? node;
  return { node: parent, offset: [...parent.childNodes].indexOf(node as ChildNode) };
};

export function spotOf(root: Element, { block: index, at }: Point): { node: Node; offset: number } {
  const { blocks, leavesOf } = known(root);
  const el = blocks.at(index) ?? root;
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
