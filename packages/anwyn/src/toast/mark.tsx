import type { ReactElement } from "react";

/** A ring that turns while the work runs, then closes round a tick, or round a mark if it failed. */
export function Mark(): ReactElement {
  return (
    <svg className="anwyn-toast-mark" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <circle cx="12" cy="12" r="9" pathLength="100" />
      <path className="anwyn-toast-tick" d="M7.8 12.4 10.7 15.2 16.2 9.2" pathLength="1" />
      <path className="anwyn-toast-bang" d="M12 7.6V12.8M12 16.2V16.3" />
    </svg>
  );
}
