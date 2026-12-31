import type { ReactElement } from "react";
import { useKeypad } from "../internal/keypad";
import type { SheetColumn } from "./types";

interface CellProps {
  column: SheetColumn;
  text: string;
  wrong: string | undefined;
  /** Names it for screen readers: its column and its row. */
  label: string;
  /** Of what's wrong, for screen readers. */
  id: string;
  onChange: (text: string) => void;
}

/** A cell that can be typed in. It's read again when it's left, or on Enter, so half a word is never called wrong. */
export function Cell({ column, text, wrong, label, id, onChange }: CellProps): ReactElement {
  const keypad = useKeypad();
  const shared = {
    "aria-label": label,
    "aria-invalid": wrong ? true : undefined,
    "aria-describedby": wrong ? id : undefined,
  };
  const options = column.kind === "choice" ? (column.options ?? []) : null;
  const known = options?.find((option) => option.toLowerCase() === text.trim().toLowerCase());
  return (
    <>
      {options ? (
        <select {...shared} value={known ?? text} onChange={(event) => onChange(event.target.value)}>
          {known === undefined ? <option value={text}>{text}</option> : null}
          {known !== undefined && !column.required ? <option value="" /> : null}
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input
          // A new one when the text changes from outside.
          key={text}
          {...shared}
          defaultValue={text}
          autoComplete="off"
          spellCheck={false}
          inputMode={column.kind === "number" ? keypad : column.kind === "email" ? "email" : undefined}
          onBlur={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onChange(event.currentTarget.value);
            } else if (event.key === "Escape" && event.currentTarget.value !== text) {
              event.stopPropagation();
              event.currentTarget.value = text;
            }
          }}
        />
      )}
      {wrong ? (
        <span id={id} className="anwyn-sheet-import-wrong">
          {wrong}
        </span>
      ) : null}
    </>
  );
}
