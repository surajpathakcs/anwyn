import { useState, type ReactElement } from "react";
import type { NotificationsLabels } from "./types";

/** The button for older ones. It stays where it is while they're fetched, so the focus does too. */
export function Older({
  onMore,
  labels,
}: {
  onMore: () => Promise<unknown>;
  labels: NotificationsLabels;
}): ReactElement {
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const ask = (): void => {
    if (state === "busy") return;
    setState("busy");
    new Promise((resolve) => resolve(onMore())).then(
      () => setState(""),
      () => setState("failed"),
    );
  };
  return (
    <div className="anwyn-notifications-older">
      {state === "failed" ? <p role="alert">{labels.olderFailed}</p> : null}
      <button type="button" aria-disabled={state === "busy"} onClick={ask}>
        {state === "busy" ? labels.loading : labels.older}
      </button>
    </div>
  );
}
