import { useEffect, useState, type DragEvent, type RefObject } from "react";
import { mightAccept } from "./accept";

export type Over = "take" | "refuse" | null;
export interface Point {
  x: number;
  y: number;
}

const carriesFiles = (event: DragEvent): boolean => Array.from(event.dataTransfer.types).includes("Files");

/** Dragging over, dropping and pasting. */
export function useDrop(
  root: RefObject<HTMLElement | null>,
  accept: string | undefined,
  onFiles: (files: File[], from: Point | null) => void,
) {
  const [over, setOver] = useState<Over>(null);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent): void => {
      const el = root.current;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (!el || !files.length || event.defaultPrevented) return;
      // Ours when the focus is inside, or nothing else has it and the pointer rests here.
      const ours = el.contains(event.target as Node) || (event.target === document.body && el.matches(":hover"));
      if (!ours) return;
      event.preventDefault();
      onFiles(files, null);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  });

  const onDragOver = (event: DragEvent<HTMLElement>): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    el.style.setProperty("--anwyn-upload-x", `${event.clientX - box.left}px`);
    el.style.setProperty("--anwyn-upload-y", `${event.clientY - box.top}px`);
    const types = Array.from(event.dataTransfer.items, (item) => item.type);
    const next = mightAccept(types, accept) ? "take" : "refuse";
    event.dataTransfer.dropEffect = "copy";
    setOver(next);
  };
  const onDragLeave = (event: DragEvent<HTMLElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
  };
  const onDrop = (event: DragEvent<HTMLElement>): void => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    setOver(null);
    onFiles(Array.from(event.dataTransfer.files), { x: event.clientX, y: event.clientY });
  };

  return { over, handlers: { onDragEnter: onDragOver, onDragOver, onDragLeave, onDrop } };
}
