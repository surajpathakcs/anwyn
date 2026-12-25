import { useEffect, useRef, type MouseEvent, type ReactElement } from "react";
import { useLatest } from "../internal/ref";
import { exactly, timeOf, timeWords, type Entry } from "./feed";
import { createFlick } from "./flick";
import type { NotificationsLabels } from "./types";

export interface RowProps {
  entry: Entry;
  id: string;
  index: number;
  size: number;
  /** The one Tab goes to. */
  current: boolean;
  unread: boolean;
  removed: boolean;
  spread: boolean;
  now: number | null;
  locale: string;
  labels: NotificationsLabels;
  onRead: () => void;
  onRemove: () => void;
  onUndo: () => void;
  onHold: (held: boolean) => void;
  onSpread: () => void;
}

export function Row({ entry, id, index, size, current, unread, removed, spread, ...props }: RowProps): ReactElement {
  const { notice, stack, under } = entry;
  const own = timeOf(notice.at); // one that waits keeps its place, and says its new time
  const { now, locale, labels } = props;
  const front = useRef<HTMLDivElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const latest = useLatest(props.onRemove);
  const tab = current ? 0 : -1;

  useEffect(() => {
    // Kept while removed too: the click that ends a flick is still on its way.
    if (!front.current) return;
    return createFlick(front.current, () => latest.current());
  }, [latest]);

  const open = (event: MouseEvent): void => {
    const own = (event.target as Element).closest("a, button, input, select, textarea, label");
    if (own && own !== link.current) return;
    // A press that has selected words was for the words.
    if (!own && String(window.getSelection() ?? "") !== "") return;
    // Safari leaves out the keys held when it's code that presses a link, and would open it here.
    const apart = event.metaKey || event.ctrlKey || event.shiftKey;
    if (!own && link.current && apart) window.open(link.current.href, "_blank", "noopener");
    // The link is pressed instead. It comes back here to be read.
    else if (!own && link.current) {
      link.current.click();
      return;
    }
    if (unread) props.onRead();
  };

  return (
    <article
      className="anwyn-notifications-row"
      data-id={notice.id}
      data-unread={unread || undefined}
      data-removed={removed || undefined}
      data-under={under || undefined}
      data-stack={stack.length > 0 && !spread ? "" : undefined}
      tabIndex={removed ? -1 : tab}
      aria-posinset={index + 1}
      aria-setsize={size}
      aria-labelledby={removed ? undefined : `${id}-title`}
      aria-describedby={removed ? undefined : `${id}-text ${id}-time`}
    >
      <div
        ref={front}
        className="anwyn-notifications-front"
        data-opens={notice.href !== undefined || unread || undefined}
        inert={removed}
        onClick={open}
      >
        <span className="anwyn-notifications-mark">
          {unread ? (
            <button type="button" className="anwyn-notifications-dot" tabIndex={tab} onClick={props.onRead}>
              <span className="anwyn-notifications-sr">
                {labels.unreadDot}. {labels.markRead}
              </span>
            </button>
          ) : null}
        </span>
        {notice.picture === undefined ? null : <span className="anwyn-notifications-picture">{notice.picture}</span>}
        <div className="anwyn-notifications-body">
          <div className="anwyn-notifications-title" id={`${id}-title`}>
            {notice.href === undefined ? (
              notice.title
            ) : (
              <a ref={link} href={notice.href} tabIndex={tab}>
                {notice.title}
              </a>
            )}
          </div>
          <div id={`${id}-text`}>{notice.text}</div>
          <div className="anwyn-notifications-foot">
            <time
              id={`${id}-time`}
              dateTime={own ? new Date(own).toISOString() : undefined}
              title={own ? exactly(own, now, locale) : undefined}
              suppressHydrationWarning
            >
              {timeWords(own, now, locale)}
            </time>
            {stack.length > 0 ? (
              <button type="button" tabIndex={tab} aria-expanded={spread} onClick={props.onSpread}>
                {spread ? labels.hide : labels.earlier(stack.length)}
              </button>
            ) : null}
            {notice.action}
          </div>
        </div>
        <button type="button" className="anwyn-notifications-remove" tabIndex={tab} onClick={props.onRemove}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
          <span className="anwyn-notifications-sr">{labels.remove}</span>
        </button>
      </div>
      {removed ? (
        <div
          className="anwyn-notifications-gone"
          onPointerEnter={(event) => event.pointerType !== "touch" && props.onHold(true)}
          onPointerLeave={(event) => event.pointerType !== "touch" && props.onHold(false)}
        >
          <span>{labels.removed}</span>
          <button
            type="button"
            onFocus={(event) => event.currentTarget.matches(":focus-visible") && props.onHold(true)}
            onBlur={() => props.onHold(false)}
            onClick={props.onUndo}
          >
            {labels.undo}
          </button>
        </div>
      ) : null}
    </article>
  );
}
