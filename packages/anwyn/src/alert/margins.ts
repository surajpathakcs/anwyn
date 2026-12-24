// The margins that meet above and below something in the page's ordinary flow.
import { collapse } from "./spacing";

type Side = "Top" | "Bottom";

const inFlow = ({ display, position, float }: CSSStyleDeclaration): boolean =>
  display !== "none" && position !== "absolute" && position !== "fixed" && float === "none";

/** Whether the margin of what's first or last in it goes out through its edge. */
const opens = (style: CSSStyleDeclaration, side: Side): boolean =>
  (style.display === "block" || style.display === "list-item") &&
  (style.overflowY === "visible" || style.overflowY === "clip") &&
  parseFloat(style[`padding${side}`]) === 0 &&
  parseFloat(style[`border${side}Width`]) === 0;

/** The nearest thing to `from` on its way: an element, or nothing at an edge. Words have no margin. */
function nearest(from: ChildNode | null, on: "nextSibling" | "previousSibling"): Element | "words" | undefined {
  for (let node = from; node; node = node[on]) {
    if (node instanceof Text && node.data.trim()) return "words";
    if (!(node instanceof Element)) continue;
    const style = getComputedStyle(node);
    if (style.display.startsWith("inline")) return "words";
    if (inFlow(style)) return node;
  }
  return undefined;
}

/** An element's own margin on one side, with that of what's inside it where the two meet. */
function marginOf(el: Element, side: Side): number {
  const style = getComputedStyle(el);
  const own = parseFloat(style[`margin${side}`]) || 0;
  if (!opens(style, side)) return own;
  const inside = side === "Top" ? nearest(el.firstChild, "nextSibling") : nearest(el.lastChild, "previousSibling");
  return inside instanceof Element ? collapse(own, marginOf(inside, side)) : own;
}

/** What `el` meets above it (`Top`) or below. `known` answers for those that are moving. */
export function marginBeside(el: Element, side: Side, known: (el: Element) => number | undefined): number {
  const on = side === "Top" ? "previousSibling" : "nextSibling";
  const beside = nearest(el[on], on);
  if (beside === "words") return 0;
  if (beside) return known(beside) ?? marginOf(beside, side === "Top" ? "Bottom" : "Top");
  const around = el.parentElement;
  if (!around || around === document.body) return 0;
  const style = getComputedStyle(around);
  if (!opens(style, side)) return 0;
  return collapse(parseFloat(style[`margin${side}`]) || 0, marginBeside(around, side, known));
}
