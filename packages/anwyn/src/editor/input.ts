// What the browser is about to do to the page, turned into changes of the text. No React.
import type { Core } from "./core";
import { backAtStart, onAtEnd, remove, split, type Edit } from "./edit";
import { orderOf } from "./keys";
import { caret, isCaret, isSame, sizeOf, spanOf, textOf, type Mark, type Point, type Selection } from "./model";
import { follow, mark, nest } from "./orders";
import { pointOf } from "./page";

const FORMATS: Record<string, Mark | undefined> = {
  formatBold: "bold",
  formatItalic: "italic",
  formatUnderline: "underline",
  formatStrikeThrough: "strike",
};
// eslint-disable-next-line @typescript-eslint/no-deprecated -- the only way that all browsers have
export const isMac = (): boolean => /mac|iphone|ipad/i.test(navigator.platform);

/** One letter as people see it, before or after a place: an emoji of seven parts is one. */
function besides(text: string, at: number, isBack: boolean): number {
  const part = isBack ? text.slice(0, at) : text.slice(at);
  const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(part);
  const size = letters.containing(isBack ? at - 1 : 0)?.segment.length ?? 0;
  return isBack ? at - size : at + size;
}

/** The part that the browser means, which knows of words and lines in any language. */
function targetOf(root: Element, event: InputEvent): Selection | null {
  const [range] = event.getTargetRanges();
  if (!(range as StaticRange | undefined) || !root.contains(range.startContainer) || !root.contains(range.endContainer))
    return null;
  return {
    anchor: pointOf(root, range.startContainer, range.startOffset),
    focus: pointOf(root, range.endContainer, range.endOffset),
  };
}

function erase(core: Core, root: Element, event: InputEvent): void {
  const { doc, sel } = core.look();
  const put = ({ doc: next, caret: at }: Edit, act: "erase" | "other"): void =>
    core.change({ doc: next, sel: caret(at) }, act);
  if (!isCaret(sel)) {
    put(remove(doc, spanOf(sel)), "other");
    return;
  }
  const { block, at } = sel.focus;
  const isBack = !event.inputType.endsWith("Forward");
  const size = sizeOf(doc[block]);
  if (isBack && at === 0) {
    put(backAtStart(doc, block), "other");
    return;
  }
  if (!isBack && at === size) {
    put(onAtEnd(doc, block), "other");
    return;
  }
  const meant = targetOf(root, event);
  const span = meant && spanOf(meant);
  const isFound = span && !isSame(span.from, span.to) && span.from.block === block && span.to.block === block;
  const other = (): Point => ({ block, at: besides(textOf(doc[block]), at, isBack) });
  const { from, to } = isFound ? span : spanOf({ anchor: sel.focus, focus: other() });
  put(remove(doc, { from, to }), "erase");
}

/** A letter in the middle of plain writing. The browser may put it in itself, which keeps its speller and a phone's corrections. */
function isEasy(core: Core, text: string): boolean {
  const { doc, sel, style } = core.look();
  const own = doc[sel.focus.block];
  const { most } = core.rules();
  return text.length === 1 && isCaret(sel) && !style && sizeOf(own) > 0 && most === Infinity;
}

interface Asks {
  /** Control K. */
  onLink: () => void;
  /** Alt F10, as in other editors: the focus goes to the tools. */
  onTools: () => void;
}

export function listen(root: HTMLElement, core: Core, { onLink, onTools }: Asks): () => void {
  let presses = 0;
  const before = (event: InputEvent): void => {
    if (core.rules().isLocked) {
      event.preventDefault();
      return;
    }
    // Some of what a phone's keyboard does can't be stopped. It's read afterwards.
    if (core.isComposing() || event.isComposing || !event.cancelable) return;
    core.sync();
    const { inputType } = event;
    const text = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
    if (inputType === "insertText" && isEasy(core, text)) return;
    event.preventDefault();
    if (["insertText", "insertReplacementText", "insertFromYank", "insertTranspose"].includes(inputType)) {
      const over = inputType === "insertText" ? null : targetOf(root, event);
      if (text) core.type(text, over ?? undefined);
    } else if (inputType === "insertParagraph") {
      const { doc, caret: at } = split(core.look().doc, spanOf(core.look().sel));
      const { style } = core.look();
      core.change({
        doc,
        sel: caret(at),
        style: sizeOf(doc[at.block]) === 0 && doc[at.block].kind !== "code" ? style : null,
      });
    } else if (inputType === "insertLineBreak") core.type("\n");
    else if (inputType.startsWith("delete") && inputType !== "deleteByDrag" && inputType !== "deleteByCut")
      erase(core, root, event);
    else if (inputType === "historyUndo") core.step("back");
    else if (inputType === "historyRedo") core.step("on");
    else {
      const name = FORMATS[inputType];
      if (name) mark(core, name);
    }
  };
  const onKey = (event: KeyboardEvent): void => {
    onSelection(); // the browser may not have told of the last press yet
    presses = 0;
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Safari says no more than this of the key that ends a word
    if (event.defaultPrevented || event.isComposing || core.isComposing() || event.keyCode === 229) return;
    if (core.rules().isLocked) return;
    core.sync();
    if (event.key === "Tab" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      if (nest(core, event.shiftKey ? -1 : 1)) event.preventDefault();
      return;
    }
    if (event.key === "F10" && event.altKey) {
      event.preventDefault();
      onTools();
      return;
    }
    const order = orderOf(event, isMac());
    if (order === null) return;
    event.preventDefault();
    if (order === "link") {
      if (core.rules().allow.link) onLink();
    } else follow(core, order);
  };
  const onSelection = (): void => {
    if (core.isComposing() || !root.contains(document.getSelection()?.anchorNode ?? null)) return;
    core.sync();
    const { doc, sel } = core.look();
    const { from, to } = spanOf(sel);
    // Three presses select a paragraph, and with it the start of the next one. That one isn't meant.
    if (presses >= 3 && to.at === 0 && to.block === from.block + 1) {
      core.select({ anchor: from, focus: { block: from.block, at: sizeOf(doc[from.block]) } });
    }
  };
  const onDown = (event: MouseEvent): void => {
    presses = event.detail;
  };
  const onInput = (): void => core.take();
  const onStart = (): void => {
    if (core.rules().isLocked) return;
    core.sync();
    core.compose(true);
  };
  const onEnd = (): void => core.compose(false);

  root.addEventListener("beforeinput", before);
  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKey);
  root.addEventListener("mousedown", onDown);
  root.addEventListener("compositionstart", onStart);
  root.addEventListener("compositionend", onEnd);
  document.addEventListener("selectionchange", onSelection);
  return () => {
    root.removeEventListener("beforeinput", before);
    root.removeEventListener("input", onInput);
    root.removeEventListener("keydown", onKey);
    root.removeEventListener("mousedown", onDown);
    root.removeEventListener("compositionstart", onStart);
    root.removeEventListener("compositionend", onEnd);
    document.removeEventListener("selectionchange", onSelection);
  };
}
