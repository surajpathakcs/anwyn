import { useRef, type ChangeEvent, type ReactElement, type RefObject } from "react";
import { useKeypad } from "../internal/keypad";
import { useIsoLayoutEffect } from "../internal/ref";
import type { Column } from "./columns";
import type { Editing } from "./use-grid";

interface FieldProps<Row> {
  id: string;
  column: Column<Row>;
  /** What the cell holds, as it would be typed. */
  text: string;
  editing: Editing | null;
  locked: boolean;
  /** Used by finger: no keyboard comes up until the cell is opened. */
  touch: boolean;
  invalid: boolean;
  describedBy: string | undefined;
  onType: (text: string, broke: boolean) => void;
}

/**
 * The one field in the grid, waiting unseen in the cell that has the keys with its text selected. So the first letter
 * typed replaces it, whatever keyboard or input method writes it, and a screen reader reads the cell as a field.
 */
export function Field<Row>(props: FieldProps<Row>): ReactElement {
  const { id, column, text, editing, locked, touch, invalid, describedBy, onType } = props;
  const field = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const keypad = useKeypad();
  const open = editing !== null;
  const opened = open && !editing.over;
  // On a phone, selected text would bring up the browser's own handles.
  const value = editing ? editing.text : touch ? "" : text;

  useIsoLayoutEffect(() => {
    const el = field.current;
    if (!el || open || composing.current || el !== document.activeElement) return;
    el.select();
  }, [open, value]);
  useIsoLayoutEffect(() => {
    const el = field.current;
    if (opened) el?.setSelectionRange(el.value.length, el.value.length);
  }, [opened]);

  const isChoice = column.kind === "choice";
  const shared = {
    id,
    className: "anwyn-grid-field",
    "data-focus": "",
    value,
    readOnly: locked,
    "aria-label": column.header,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy,
    autoComplete: "off",
    autoCorrect: "off",
    autoCapitalize: column.kind === "text" ? undefined : "off",
    spellCheck: open && column.kind === "text",
    enterKeyHint: "done",
    inputMode: touch && (!open || isChoice) ? "none" : column.kind === "number" ? keypad : undefined,
    onFocus: () => {
      if (!open) field.current?.select();
    },
    onCompositionStart: () => {
      composing.current = true;
    },
    onCompositionEnd: () => {
      composing.current = false;
    },
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      // A phone's Enter writes a line break without saying which key it was.
      const { inputType } = event.nativeEvent as InputEvent;
      onType(event.target.value, inputType === "insertLineBreak" || inputType === "insertParagraph");
    },
  } as const;

  return isChoice ? (
    <input
      {...shared}
      ref={field as RefObject<HTMLInputElement>}
      type="text"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? `${id}-list` : undefined}
      aria-activedescendant={open && editing.pick >= 0 ? `${id}-${editing.pick}` : undefined}
    />
  ) : (
    <textarea {...shared} ref={field as RefObject<HTMLTextAreaElement>} rows={1} />
  );
}
