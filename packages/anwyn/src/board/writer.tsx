// The empty card a new one is written on, at the foot of its column.
import { useEffect, useRef, type ClipboardEvent, type FocusEvent, type KeyboardEvent, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { linesOf } from "./lines";

interface WriterProps {
  label: string;
  /** How many cards the column holds: when it changes, the field is scrolled back into view. */
  count: number;
  onKeep: (lines: readonly string[]) => void;
  onClose: () => void;
}

/** As tall as its words, up to the stylesheet's limit. */
const grow = (field: HTMLTextAreaElement): void => {
  field.style.height = "auto";
  if (field.scrollHeight > 0) field.style.height = `${field.scrollHeight}px`;
};
/** Keeps the whole card in view, not only the field on it. */
const reveal = (field: HTMLTextAreaElement | null): void => {
  const card = field?.closest("li");
  if (card && "scrollIntoView" in card) card.scrollIntoView({ block: "nearest", inline: "nearest" });
};

export function Writer({ label, count, onKeep, onClose }: WriterProps): ReactElement {
  const field = useRef<HTMLTextAreaElement>(null);
  /** Set on closing, so the blur that follows does nothing. */
  const done = useRef(false);

  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  useEffect(() => reveal(field.current), [count]);

  const keep = (lines: readonly string[]): void => {
    const el = field.current;
    if (!el) return;
    el.value = "";
    grow(el);
    onKeep(lines);
  };

  /** Closes, and hands the focus back to Add. */
  const leave = (el: HTMLElement): void => {
    const column = el.closest(".anwyn-board-column");
    done.current = true;
    flushSync(onClose);
    column?.querySelector<HTMLButtonElement>(".anwyn-board-add")?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    // An input method uses these keys itself. 229 is how Safari says so.
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Safari's last composing Enter shows no other way
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      leave(event.currentTarget);
    } else if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      const text = event.currentTarget.value.trim();
      if (text) keep([text]);
      else leave(event.currentTarget);
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>): void => {
    const pasted = event.clipboardData.getData("text");
    if (linesOf(pasted).length < 2) return;
    event.preventDefault();
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    keep(linesOf(value.slice(0, selectionStart) + pasted + value.slice(selectionEnd)));
  };

  const onBlur = (event: FocusEvent<HTMLTextAreaElement>): void => {
    // Still the active element: it was the window that lost focus.
    if (done.current || event.target === document.activeElement) return;
    const text = event.target.value.trim();
    if (text) keep([text]);
    done.current = true;
    flushSync(onClose);
  };

  return (
    <li className="anwyn-board-writer">
      <textarea
        ref={field}
        rows={1}
        aria-label={label}
        placeholder={label}
        enterKeyHint="enter"
        onInput={(event) => {
          grow(event.currentTarget);
          reveal(event.currentTarget);
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onBlur={onBlur}
      />
    </li>
  );
}
