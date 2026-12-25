// What's known of the page since it was last looked at, so that a letter costs one paragraph and not the whole text.
// Whoever changes the page, we or the browser or an extension, the observer says where. No React.
import type { Doc } from "./model";
import type { Twig } from "./tree";

export const BLOCKS = "p, h2, h3, li, pre";

export type Leaf = Text | HTMLBRElement;

export interface Known {
  /** The elements that are blocks, in their order. */
  blocks: Element[];
  /** Which elements are exactly as this has them. */
  drawn: WeakMap<Node, Twig>;
  /** The letters and line breaks of one block, without those of the lists in it. */
  leavesOf: (el: Element) => readonly Leaf[];
  /** The text that all of it was drawn from, if nobody has been at it since. */
  shown: Doc | null;
  /** No text is where there should be none. */
  isSound: boolean;
}
interface Page extends Omit<Known, "blocks"> {
  blocks: Element[] | null;
  leaves: WeakMap<Node, Leaf[]>;
  watch: MutationObserver;
}

const pages = new WeakMap<Element, Page>();

const hasElement = (nodes: NodeList): boolean => {
  for (const node of nodes) if (node.nodeType === 1) return true;
  return false;
};

function leavesIn(el: Node, out: Leaf[] = []): Leaf[] {
  for (const node of el.childNodes) {
    if (node.nodeType === 3) {
      if ((node as Text).data !== "") out.push(node as Text);
    } else if (node instanceof HTMLBRElement) out.push(node);
    else if (!(node instanceof Element && /^[uo]l$/.test(node.localName))) leavesIn(node, out);
  }
  return out;
}

function note(root: Element, page: Page, records: readonly MutationRecord[]): void {
  const forget = (node: Node): void => {
    page.drawn.delete(node);
    page.leaves.delete(node);
  };
  for (const { target, addedNodes, removedNodes } of records) {
    page.shown = null;
    for (let node: Node | null = target; node && node !== root; node = node.parentNode) forget(node);
    // One that was taken out and changed there may come back.
    for (const node of addedNodes) {
      forget(node);
      if (node instanceof Element) for (const el of node.querySelectorAll("*")) forget(el);
    }
    const own = (target instanceof Element ? target : target.parentElement)?.closest(BLOCKS);
    if (own && root.contains(own) && !hasElement(addedNodes) && !hasElement(removedNodes)) continue;
    page.blocks = null;
    page.isSound = false;
  }
}

/** Ask anew each time: what has happened until now is taken in first. */
export function known(root: Element): Known {
  let page = pages.get(root);
  if (!page) {
    const made: Page = {
      ...{ blocks: null, drawn: new WeakMap(), leaves: new WeakMap(), shown: null, isSound: false },
      leavesOf: (el) => {
        const leaves = made.leaves.get(el) ?? leavesIn(el);
        made.leaves.set(el, leaves);
        return leaves;
      },
      watch: new MutationObserver((records) => note(root, made, records)),
    };
    made.watch.observe(root, { subtree: true, childList: true, characterData: true, attributeFilter: ["href"] });
    pages.set(root, (page = made));
  }
  note(root, page, page.watch.takeRecords());
  page.blocks ??= [...root.querySelectorAll(BLOCKS)];
  return page as Known;
}
