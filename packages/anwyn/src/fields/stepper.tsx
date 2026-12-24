import type { ReactElement } from "react";

interface StepperProps {
  way: 1 | -1;
  label: string;
  controls: string;
  /** At the limit, or the field is off. It stays a button, so a press that reaches the limit still ends. */
  off: boolean;
  onPress: () => void;
  onActivate: () => void;
}

/** The minus or the plus. The keyboard has the arrow keys, so it isn't a tab stop. */
export function Stepper({ way, label, controls, off, onPress, onActivate }: StepperProps): ReactElement {
  return (
    <button
      type="button"
      className="anwyn-field-step"
      tabIndex={-1}
      aria-label={label}
      aria-controls={controls}
      aria-disabled={off || undefined}
      // Pressing leaves the focus where it was.
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (!off && event.button === 0) onPress();
      }}
      // A click without a pointer: a screen reader or a script.
      onClick={(event) => {
        if (!off && event.detail === 0) onActivate();
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={way > 0 ? "M3 8h10M8 3v10" : "M3 8h10"} />
      </svg>
    </button>
  );
}
