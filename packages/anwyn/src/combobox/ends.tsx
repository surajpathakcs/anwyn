// The two buttons at the end of the field.
import type { ReactElement } from "react";
import type { ComboboxLabels } from "./types";

interface EndsProps {
  /** There is something to clear. */
  clearable: boolean;
  open: boolean;
  disabled: boolean;
  words: ComboboxLabels;
  onClear: () => void;
  onToggle: () => void;
}

export function Ends({ clearable, open, disabled, words, onClear, onToggle }: EndsProps): ReactElement {
  return (
    <span className="anwyn-combobox-ends">
      {clearable ? (
        <button type="button" tabIndex={-1} aria-label={words.clear} onClick={onClear}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m5 5 6 6m0-6-6 6" />
          </svg>
        </button>
      ) : null}
      <button
        type="button"
        tabIndex={-1}
        aria-label={words.open}
        aria-expanded={open}
        disabled={disabled}
        onClick={onToggle}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
    </span>
  );
}
