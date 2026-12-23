import type { ReactElement } from "react";
import type { SelectOption } from "./types";

/** What an option looks like. The same on the button and in its row, so that one can lie over the other. */
export function Face({ option }: { option: SelectOption }): ReactElement {
  return (
    <span className="anwyn-select-face">
      {option.icon !== undefined ? <span className="anwyn-select-icon">{option.icon}</span> : null}
      <span className="anwyn-select-label">{option.label}</span>
      {option.detail !== undefined ? <span className="anwyn-select-detail">{option.detail}</span> : null}
    </span>
  );
}

/** The small drawing at the end: a tick on the chosen row, arrows on the button. */
export function Sign({ d }: { d: string }): ReactElement {
  return (
    <svg className="anwyn-select-sign" viewBox="0 0 16 16" focusable="false" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
