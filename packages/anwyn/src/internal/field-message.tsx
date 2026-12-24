import { useState, type ReactElement, type ReactNode } from "react";

interface FieldMessageProps {
  /** What the piece's class names start with: "anwyn-phone". */
  prefix: string;
  /** The field's id; the hint and the error are named after it. */
  id: string;
  hint?: ReactNode;
  error: string | null | undefined;
}

/** The words beneath a field. The hint and the error lie in one place, so swapping them moves nothing. */
export function FieldMessage({ prefix, id, hint, error }: FieldMessageProps): ReactElement {
  // The last error stays written while it folds away.
  const [said, setSaid] = useState(error);
  if (error && error !== said) setSaid(error);

  return (
    <div className={`${prefix}-message`}>
      {hint ? (
        <div id={`${id}-hint`} className={`${prefix}-hint`} data-anwyn-away={error ? "" : undefined}>
          {hint}
        </div>
      ) : null}
      <div aria-live="polite">
        <div className={`${prefix}-error`} data-anwyn-open={error ? "" : undefined}>
          <div id={`${id}-error`}>{said}</div>
        </div>
      </div>
    </div>
  );
}
