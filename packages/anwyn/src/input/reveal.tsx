import { useRef, useState, type ReactElement, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import type { InputLabels } from "./types";

/** Whether the password is shown. The browser moves the caret when the type changes, so this puts it back. */
export function useReveal(input: RefObject<HTMLInputElement | null>): [shown: boolean, toggle: () => void] {
  const [shown, setShown] = useState(false);
  const caret = useRef<[number | null, number | null] | null>(null);

  useIsoLayoutEffect(() => {
    if (caret.current) input.current?.setSelectionRange(...caret.current);
    caret.current = null;
  }, [input, shown]);

  const toggle = (): void => {
    const el = input.current;
    // Without focus there is no caret to keep, and Safari would take the focus from the button.
    caret.current = el && el === document.activeElement ? [el.selectionStart, el.selectionEnd] : null;
    setShown(!shown);
  };
  return [shown, toggle];
}

interface RevealProps {
  shown: boolean;
  onToggle: () => void;
  controls: string;
  labels: InputLabels;
  disabled?: boolean;
}

/** An eye that is open while the password can be read. */
export function Reveal({ shown, onToggle, controls, labels, disabled }: RevealProps): ReactElement {
  return (
    <button
      type="button"
      className="anwyn-input-reveal"
      aria-label={shown ? labels.hide : labels.show}
      aria-controls={controls}
      disabled={disabled}
      data-anwyn-shown={shown ? "" : undefined}
      // Pressing it leaves the caret in the field.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onToggle}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="2.6" />
        <path d="M2 10Q10 1 18 10" />
        <path d="M2 10Q10 19 18 10" />
        <path d="M4.9 12.9 3.7 14.6M10 14.3v2.1M15.1 12.9l1.2 1.7" />
      </svg>
    </button>
  );
}
