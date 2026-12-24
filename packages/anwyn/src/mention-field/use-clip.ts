// Names stay names when they're cut, copied or dragged from one mention field to another, or within one.
import type { ClipboardEvent, DragEvent } from "react";
import { pack, TYPE, unpack } from "./clip";
import { typeOver, type useNote } from "./use-note";

type Area = HTMLTextAreaElement;

const plain = (text: string): string => text.replace(/\r\n?/g, "\n");

/** What was last taken from a field on this page: a browser may keep only the plain text of it. */
let last = { text: "", packed: "" };

interface Clip {
  onCopy: (event: ClipboardEvent<Area>) => void;
  onCut: (event: ClipboardEvent<Area>) => void;
  onPaste: (event: ClipboardEvent<Area>) => void;
  onDragStart: (event: DragEvent<Area>) => void;
  onDrop: (event: DragEvent<Area>) => void;
}

export function useClip(notes: ReturnType<typeof useNote>, triggers: readonly string[]): Clip {
  /** Adds the names that are selected. False if there are none, and the browser can do it all. */
  const give = (el: Area, data: DataTransfer): boolean => {
    const { selectionStart: start, selectionEnd: end } = el;
    const packed = pack(notes.note, start, end);
    if (packed === null) return false;
    last = { text: el.value.slice(start, end), packed };
    data.setData("text/plain", last.text);
    data.setData(TYPE, packed);
    return true;
  };
  /** The browser puts in the text itself, so it can be undone. */
  const get = (data: DataTransfer): void => {
    const text = plain(data.getData("text/plain"));
    const packed = data.getData(TYPE) || (text === plain(last.text) ? last.packed : "");
    notes.expect(unpack(packed, text, triggers), text);
  };

  return {
    onCopy: (event) => {
      if (give(event.currentTarget, event.clipboardData)) event.preventDefault();
    },
    onCut: (event) => {
      const el = event.currentTarget;
      if (el.readOnly || !give(el, event.clipboardData)) return;
      event.preventDefault();
      typeOver(el, el.selectionStart, el.selectionEnd, "");
    },
    onPaste: (event) => get(event.clipboardData),
    onDragStart: (event) => void give(event.currentTarget, event.dataTransfer),
    onDrop: (event) => get(event.dataTransfer),
  };
}
