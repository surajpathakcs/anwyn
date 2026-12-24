import type { ReactElement } from "react";
import type { SignatureLabels } from "./types";

interface ToolsProps {
  labels: SignatureLabels;
  canUndo: boolean;
  canClear: boolean;
  disabled: boolean;
  onUndo: () => void;
  onClear: () => void;
}

/** Undo and Clear, at the pad's top corner. One that can do nothing stays put, so focus is not lost. */
export function Tools({ labels, canUndo, canClear, disabled, onUndo, onClear }: ToolsProps): ReactElement {
  const button = (name: string, can: boolean, act: () => void, d: string): ReactElement => (
    <button
      type="button"
      className="anwyn-signature-tool"
      aria-label={name}
      title={name}
      aria-disabled={can ? undefined : true}
      disabled={disabled}
      onClick={act}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  );
  return (
    <div className="anwyn-signature-tools">
      {button(labels.undo, canUndo, onUndo, "M5.5 3.5 2.5 6.5l3 3M2.5 6.5h7a3.5 3.5 0 0 1 0 7H7")}
      {button(labels.clear, canClear, onClear, "M4 4l8 8M12 4l-8 8")}
    </div>
  );
}
