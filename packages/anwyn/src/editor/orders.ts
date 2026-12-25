// What the tools and the keys ask for, done to the text.
import type { Core } from "./core";
import { flip, indent, kindOf, marksOf, setMark, toggleKind } from "./form";
import type { Order } from "./keys";
import { isCaret, spanOf, type Kind, type Mark } from "./model";

export function mark(core: Core, name: Mark): void {
  const { doc, sel, style } = core.look();
  if (!core.rules().allow.mark(name)) return;
  const marks = style?.marks ?? marksOf(doc, sel);
  if (!isCaret(sel)) core.change({ doc: setMark(doc, spanOf(sel), name, !marks.includes(name)), sel });
  // Kept for what's typed next.
  else if (doc[sel.focus.block].kind !== "code") core.change({ style: { marks: flip(marks, name), link: null } });
}

export function form(core: Core, kind: Kind): void {
  const { doc, sel } = core.look();
  if (core.rules().allow.kind(kind)) core.change(toggleKind(doc, sel, kind));
}

/** Tab. False if it isn't ours, and should leave the field. */
export function nest(core: Core, by: 1 | -1): boolean {
  const { doc, sel } = core.look();
  const kind = kindOf(doc, sel);
  const next = indent(doc, sel, by);
  if (next) core.change({ doc: next, sel });
  // Tab stays in a list even where it can do nothing. Shift Tab always gets out in the end.
  return next !== null || (by === 1 && (kind === "ul" || kind === "ol"));
}

export function follow(core: Core, order: Exclude<Order, "link" | null>): void {
  if ("mark" in order) mark(core, order.mark);
  else if ("kind" in order) form(core, order.kind);
  else core.step(order.step);
}
