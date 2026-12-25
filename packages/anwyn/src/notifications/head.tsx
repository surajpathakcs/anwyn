import type { ReactElement } from "react";
import type { NotificationsLabels } from "./types";

export interface HeadProps {
  filter: boolean;
  unreadOnly: boolean;
  unread: number;
  labels: NotificationsLabels;
  onChoose: (unreadOnly: boolean) => void;
  onMarkAll: () => void;
}

/** All or Unread, and marking everything read. It's there from the start, so it never pushes the list down. */
export function Head({ filter, unreadOnly, unread, labels, onChoose, onMarkAll }: HeadProps): ReactElement {
  return (
    <div className="anwyn-notifications-head">
      {filter ? (
        <div role="group" aria-label={labels.list} className="anwyn-notifications-filter">
          <button type="button" aria-pressed={!unreadOnly} onClick={() => onChoose(false)}>
            {labels.all}
          </button>
          <button type="button" aria-pressed={unreadOnly} onClick={() => onChoose(true)}>
            {labels.unread}
          </button>
        </div>
      ) : null}
      <button
        type="button"
        className="anwyn-notifications-all"
        aria-disabled={unread === 0}
        onClick={() => unread > 0 && onMarkAll()}
      >
        {labels.markAll}
      </button>
    </div>
  );
}
