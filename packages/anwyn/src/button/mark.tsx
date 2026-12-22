import type { ReactElement } from "react";

/** The ring that turns while work runs, then closes around a tick, or around a mark if the work failed. */
export function Mark(): ReactElement {
  return (
    <span className="anwyn-button-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <circle className="anwyn-button-ring" cx="12" cy="12" r="9" pathLength="100" />
        <path className="anwyn-button-tick" d="M7.8 12.4 10.7 15.2 16.2 9.2" pathLength="1" />
        <path className="anwyn-button-bang" d="M12 7.6V12.8M12 16.2V16.3" />
      </svg>
    </span>
  );
}
