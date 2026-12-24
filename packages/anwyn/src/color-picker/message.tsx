import { useState, type ReactElement, type ReactNode } from "react";

interface MessageProps {
  /** The field's id; the hint and the error are named after it. */
  id: string;
  hint?: ReactNode;
  error: string | null | undefined;
}

/** The words beneath a field. The hint and the error lie in one place, so swapping them moves nothing. */
export function Message({ id, hint, error }: MessageProps): ReactElement {
  // The last error stays written while it folds away.
  const [said, setSaid] = useState(error);
  if (error && error !== said) setSaid(error);

  return (
    <div className="anwyn-color-message">
      {hint ? (
        <div id={`${id}-hint`} className="anwyn-color-hint" data-anwyn-away={error ? "" : undefined}>
          {hint}
        </div>
      ) : null}
      <div aria-live="polite">
        <div className="anwyn-color-error" data-anwyn-open={error ? "" : undefined}>
          <div id={`${id}-error`}>{said}</div>
        </div>
      </div>
    </div>
  );
}
