import { useState, type ReactElement } from "react";

/** What is wrong, beneath the pad. */
export function Message({ id, error }: { id: string; error: string | null }): ReactElement {
  // The last error stays written while it folds away.
  const [said, setSaid] = useState(error);
  if (error && error !== said) setSaid(error);

  return (
    <div className="anwyn-signature-message" aria-live="polite">
      <div className="anwyn-signature-error" data-anwyn-open={error ? "" : undefined}>
        <div id={id}>{said}</div>
      </div>
    </div>
  );
}
