import { useEffect, useId, useState, type DragEvent, type ReactElement, type RefObject } from "react";
import type { SheetImportLabels } from "./types";
import type { Sheet } from "./use-sheet";

interface PickProps {
  sheet: Sheet;
  label: string;
  labels: SheetImportLabels;
  root: RefObject<HTMLElement | null>;
}

/** Where a file is chosen, dropped, or its cells pasted. */
export function Pick({ sheet, label, labels, root }: PickProps): ReactElement {
  const id = useId();
  const [over, setOver] = useState(false);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent): void => {
      const el = root.current;
      const from = event.target as Node;
      // Ours when the focus is inside, or nothing else has it and the pointer rests here.
      if (!el || event.defaultPrevented || !(el.contains(from) || (from === document.body && el.matches(":hover"))))
        return;
      const file = event.clipboardData?.files.item(0);
      const text = event.clipboardData?.getData("text/plain") ?? "";
      // Copied cells come with a picture of themselves, so the text goes first.
      if (!text.trim() && !file) return;
      event.preventDefault();
      if (text.trim()) sheet.paste(text);
      else if (file) void sheet.read(file);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  });

  const onDragOver = (event: DragEvent): void => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setOver(true);
  };
  return (
    <div
      className="anwyn-sheet-import-pick"
      data-anwyn-over={over ? "" : undefined}
      onDragEnter={onDragOver}
      onDragOver={onDragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (event.dataTransfer.files.length) void sheet.read(event.dataTransfer.files[0]);
      }}
    >
      <input
        id={id}
        className="anwyn-sheet-import-input"
        type="file"
        accept=".xlsx,.csv,.tsv,.txt,text/csv"
        aria-label={`${label}: ${labels.choose}`}
        aria-describedby={`${id}-about`}
        onChange={(event) => {
          const file = event.target.files?.item(0);
          // Emptied, so the same file can be chosen again once it's been corrected.
          event.target.value = "";
          if (file) void sheet.read(file);
        }}
      />
      <label htmlFor={id} className="anwyn-sheet-import-face">
        <svg viewBox="0 0 48 40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="4.75" y="4.75" width="38.500" height="30.500" rx="4" />
          <path d="M5 14h38M5 24.500h38M17 14v21M30 14v21" />
        </svg>
        <span className="anwyn-sheet-import-choose">{sheet.reading ? labels.reading : labels.choose}</span>
        <span id={`${id}-about`} className="anwyn-sheet-import-quiet">
          {labels.drop}
          <br />
          {labels.takes}
        </span>
      </label>
    </div>
  );
}
