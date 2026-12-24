// Names stay names when they're cut, copied or dragged from one mention field to another, or within one.
import type { ClipboardEvent, DragEvent } from "react";
import { pack, TYPE, unpack } from "./clip";
import { typeOver, type useNote } from "./use-note";

type Area = HTMLTextAreaElement;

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
    data.setData("text/plain", el.value.slice(start, end));
    data.setData(TYPE, packed);
    return true;
  };
  /** The browser puts in the text itself, so it can be undone. */
  const get = (data: DataTransfer): void => {
    const text = data.getData("text/plain").replace(/\r\n?/g, "\n");
    notes.expect(unpack(data.getData(TYPE), text, triggers), text);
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
