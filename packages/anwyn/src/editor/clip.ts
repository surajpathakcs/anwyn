// Copying, pasting and dragging. What goes out is our HTML, and what comes in goes through the sieve. No React.
import { soleAddress } from "./address";
import type { Core } from "./core";
import { after, insertBlocks, insertText, remove, slice } from "./edit";
import { fit } from "./room";
import { marksOf, setLink } from "./form";
import { caret, isBefore, isCaret, isSame, lengthOf, spanOf, type Doc, type Point, type Span } from "./model";
import { pointOf } from "./page";
import { read, readText } from "./read";
import { plainOf, write } from "./tree";

function pointAt({ clientX: x, clientY: y }: MouseEvent, root: Element): Point | null {
  // Older Safaris have only the second.
  const page = document as Partial<Pick<Document, "caretPositionFromPoint" | "caretRangeFromPoint">>;
  const found = page.caretPositionFromPoint?.call(document, x, y);
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- see above
  const range = found ? null : page.caretRangeFromPoint?.call(document, x, y);
  const [node, offset] = found ? [found.offsetNode, found.offset] : [range?.startContainer, range?.startOffset ?? 0];
  return node && root.contains(node) ? pointOf(root, node, offset) : null;
}

export function listenClip(root: HTMLElement, core: Core): () => void {
  let dragged: Span | null = null;

  const give = (data: DataTransfer): boolean => {
    const { doc, sel } = core.look();
    if (isCaret(sel)) return false;
    const part = slice(doc, spanOf(sel));
    data.setData("text/html", write(part));
    data.setData("text/plain", plainOf(part));
    return true;
  };
  const put = (data: DataTransfer): void => {
    const { doc, sel } = core.look();
    const { allow, most } = core.rules();
    const [html, text] = [data.getData("text/html"), data.getData("text/plain")];
    const span = spanOf(sel);
    const isCode = doc[span.from.block].kind === "code";
    const address = allow.link && !isCode ? soleAddress(text) : null;
    if (address && !isCaret(sel)) {
      core.change({ doc: setLink(doc, span, address), sel });
      return;
    }
    const room = most - lengthOf(isCaret(sel) ? doc : remove(doc, span).doc);
    if (address && text.trim().length <= room) {
      const marks = core.look().style?.marks ?? marksOf(doc, sel);
      const { doc: next, caret: at } = insertText(doc, span, text.trim(), { marks, link: address });
      core.change({ doc: next, sel: caret(at), style: { marks, link: null } });
      return;
    }
    const found: Doc = html && !isCode ? read(html, allow) : readText(text);
    // A picture alone, say.
    if (lengthOf(found) === 0 && text === "") return;
    const blocks = lengthOf(found) === 0 ? readText(text) : found;
    const fits = fit(blocks, room);
    const isFull = lengthOf(fits) < lengthOf(blocks);
    if (isFull && lengthOf(fits) === 0) {
      core.change({ isFull });
      return;
    }
    const { doc: next, caret: at } = insertBlocks(doc, span, fits);
    core.change({ doc: next, sel: caret(at), isFull });
  };

  const onCopy = (event: ClipboardEvent): void => {
    core.sync();
    if (!event.clipboardData || !give(event.clipboardData)) return;
    event.preventDefault();
    if (event.type !== "cut" || core.rules().isLocked) return;
    const { doc, caret: at } = remove(core.look().doc, spanOf(core.look().sel));
    core.change({ doc, sel: caret(at) });
  };
  const onPaste = (event: ClipboardEvent): void => {
    event.preventDefault();
    if (core.rules().isLocked || !event.clipboardData) return;
    core.sync();
    put(event.clipboardData);
  };
  const onDragStart = (event: DragEvent): void => {
    core.sync();
    dragged = null;
    if (!event.dataTransfer || !give(event.dataTransfer)) return;
    if (!core.rules().isLocked) dragged = spanOf(core.look().sel);
  };
  const onDragEnd = (): void => {
    dragged = null;
  };
  const onDrop = (event: DragEvent): void => {
    event.preventDefault();
    const { dataTransfer } = event;
    const at = pointAt(event, root);
    if (core.rules().isLocked || !dataTransfer || !at) return;
    const from = dragged;
    dragged = null;
    if (from && !event.ctrlKey && !event.altKey) {
      const isInside = !isBefore(at, from.from) && !isBefore(from.to, at);
      if (isInside) return;
      const { doc } = core.look();
      const moved = slice(doc, from);
      const { doc: rest } = remove(doc, from);
      const to = lengthOf(rest) === 0 ? { block: 0, at: 0 } : after(at, from);
      const { doc: next, caret: end } = insertBlocks(rest, { from: to, to }, moved);
      core.focus();
      core.change({ doc: next, sel: caret(end) });
      return;
    }
    core.focus();
    if (!isSame(core.look().sel.focus, at) || !isCaret(core.look().sel)) core.select(caret(at));
    put(dataTransfer);
  };

  const all = { copy: onCopy, cut: onCopy, paste: onPaste } as const;
  for (const [name, hear] of Object.entries(all)) root.addEventListener(name, hear as EventListener);
  root.addEventListener("dragstart", onDragStart);
  root.addEventListener("dragend", onDragEnd);
  root.addEventListener("drop", onDrop);
  return () => {
    for (const [name, hear] of Object.entries(all)) root.removeEventListener(name, hear as EventListener);
    root.removeEventListener("dragstart", onDragStart);
    root.removeEventListener("dragend", onDragEnd);
    root.removeEventListener("drop", onDrop);
  };
}
