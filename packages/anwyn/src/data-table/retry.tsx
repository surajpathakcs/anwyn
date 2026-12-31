// What went wrong with the rows, and another go at them.
import { useRef, type ReactElement, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import type { DataTableLabels } from "./types";

interface RetryProps {
  /** Asked again, and not yet answered. The button stays for it, so the focus does too. */
  isTrying: boolean;
  onRetry: () => void;
  /** Has the focus once the rows are here and the button goes. */
  after: RefObject<HTMLElement | null>;
  labels: DataTableLabels;
}

export function Retry({ isTrying, onRetry, after, labels }: RetryProps): ReactElement {
  const button = useRef<HTMLButtonElement>(null);
  useIsoLayoutEffect(() => {
    const at = button;
    const to = after;
    return () => {
      if (document.activeElement === at.current) to.current?.focus({ preventScroll: true });
    };
  }, [after]);

  return (
    <span className="anwyn-data-table-failed">
      {/* Emptied meanwhile, so that failing again is said again. */}
      <span role="alert">{isTrying ? null : labels.failed}</span>
      <button
        ref={button}
        type="button"
        aria-disabled={isTrying || undefined}
        onClick={(event) => {
          // Safari doesn't focus what's clicked.
          event.currentTarget.focus({ preventScroll: true });
          if (!isTrying) onRetry();
        }}
      >
        {labels.retry}
      </button>
    </span>
  );
}
