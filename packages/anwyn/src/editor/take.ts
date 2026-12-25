// What the browser wrote in the page by itself, taken into the text.
import type { Allowed } from "./allow";
import { editOf, insertText } from "./edit";
import { caret, textOf, within, type Doc, type Selection, type State } from "./model";
import { linesIn, pointOf } from "./page";
import { rawOf } from "./read";
import { sieve } from "./sieve";

export function takeFrom(root: Element, was: State, allow: Allowed): { doc: Doc; sel: Selection; typed: string } {
  const sel = document.getSelection();
  const at =
    sel?.focusNode && root.contains(sel.focusNode) ? pointOf(root, sel.focusNode, sel.focusOffset) : was.sel.focus;
  const lines = linesIn(root, was.doc);
  if (lines?.length !== was.doc.length) {
    // It joined or cut blocks: then the page is read as if it had been pasted.
    const doc = sieve(rawOf(root), allow, true);
    return { doc, sel: caret(within(doc, at)), typed: "" };
  }
  let { doc } = was;
  let typed = "";
  lines.forEach((line, block) => {
    const old = textOf(doc[block]);
    if (line === null || line === old) return;
    const { from, to, text } = editOf(old, line, at.block === block ? at.at : line.length);
    typed = text;
    ({ doc } = insertText(doc, { from: { block, at: from }, to: { block, at: to } }, text, was.style ?? undefined));
  });
  return { doc, sel: caret(within(doc, at)), typed };
}
