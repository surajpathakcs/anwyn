import { Fragment, type KeyboardEventHandler, type ReactElement } from "react";
import { dayOf, type Entry } from "./feed";
import { Row } from "./row";
import type { NotificationsLabels } from "./types";

export interface FeedProps {
  list: readonly Entry[];
  id: string;
  more: boolean;
  /** The threads that are spread. */
  spread: ReadonlySet<string>;
  /** The rows that offer an undo. */
  pending: ReadonlyMap<string, unknown>;
  current: string | null;
  now: number | null;
  locale: string;
  labels: NotificationsLabels;
  onKeyDown: KeyboardEventHandler;
  isUnread: (entry: Entry) => boolean;
  onRead: (entry: Entry) => void;
  onRemove: (entry: Entry) => void;
  onUndo: (key: string) => void;
  onHold: (key: string, held: boolean) => void;
  onSpread: (group: string, head: string) => void;
}

/** The rows, each day under its name. They're all siblings, so a row is never made again for moving between days. */
export function Feed({
  list,
  id,
  more,
  spread,
  pending,
  current,
  now,
  locale,
  labels,
  ...props
}: FeedProps): ReactElement {
  const days = list.map(({ time }) => dayOf(time, now, locale, labels));
  return (
    <div role="feed" aria-label={labels.list} tabIndex={-1} onKeyDown={props.onKeyDown}>
      {list.map((entry, index) => {
        const { notice } = entry;
        const day = days[index];
        const heading = !entry.under && day.key !== days[index - 1]?.key;
        return (
          <Fragment key={notice.id}>
            {heading ? (
              <h3 className="anwyn-notifications-day" suppressHydrationWarning>
                {day.word}
              </h3>
            ) : null}
            <Row
              entry={entry}
              id={`${id}-${index}`}
              index={index}
              size={more ? -1 : list.length}
              current={current === notice.id}
              unread={props.isUnread(entry)}
              removed={pending.has(notice.id)}
              spread={notice.group !== undefined && spread.has(notice.group)}
              now={now}
              locale={locale}
              labels={labels}
              onRead={() => props.onRead(entry)}
              onRemove={() => props.onRemove(entry)}
              onUndo={() => props.onUndo(notice.id)}
              onHold={(held) => props.onHold(notice.id, held)}
              onSpread={() => props.onSpread(notice.group ?? "", notice.id)}
            />
          </Fragment>
        );
      })}
    </div>
  );
}
