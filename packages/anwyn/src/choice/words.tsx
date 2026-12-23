import type { ReactElement, ReactNode } from "react";

/** The label and hint beside a control. The hint stays outside the label so it isn't read as part of the name. */
export function Words({ id, label, hint }: { id: string; label: ReactNode; hint: ReactNode }): ReactElement {
  return (
    <span className="anwyn-choice-words">
      <label htmlFor={id}>{label}</label>
      {hint ? (
        <span id={`${id}-hint`} className="anwyn-choice-hint">
          {hint}
        </span>
      ) : null}
    </span>
  );
}
