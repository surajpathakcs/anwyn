import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** One thing that happened. */
export interface Notice {
  /** Unique. The same id again is the same notice, changed; with a later `at` it is news once more. */
  id: string;
  title: ReactNode;
  text?: ReactNode;
  /** When it happened: a Date, or a string that Date can read. */
  at: string | Date;
  read?: boolean;
  /** Notices of one thread: stacked under the newest. */
  group?: string;
  /** A small picture or icon, shown in a square. */
  picture?: ReactNode;
  /** Where opening it goes. */
  href?: string;
  /** A button or link of your own, under the words. */
  action?: ReactNode;
}

export interface NotificationsProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Any order: they are shown newest first. */
  items: readonly Notice[];
  /** Called when rows are opened or marked read. A promise that rejects makes them unread again. */
  onRead?: (ids: string[]) => unknown;
  /**
   * Called once the few seconds for undoing have passed, or when the list is taken away or the page left before then
   * (send it with `keepalive`). Take them out of `items`. If the promise rejects, or they are still there 400 ms after it, they come back.
   */
  onRemove?: (ids: string[]) => unknown;
  /** Fetches older ones. */
  onMore?: () => Promise<unknown>;
  /** Whether there are older ones to fetch. */
  more?: boolean;
  /** Offers All and Unread. Default false. */
  filter?: boolean;
  /** What an empty list says. Default "Nothing new." */
  empty?: ReactNode;
  /** For dates and times. Default "en-US". */
  locale?: string;
  labels?: Partial<NotificationsLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. */
  theme?: Theme;
}

export interface NotificationsLabels {
  list: string;
  all: string;
  unread: string;
  markAll: string;
  markRead: string;
  unreadDot: string;
  remove: string;
  removed: string;
  undo: string;
  fresh: (count: number) => string;
  earlier: (count: number) => string;
  hide: string;
  older: string;
  loading: string;
  today: string;
  yesterday: string;
  readFailed: string;
  removeFailed: string;
  olderFailed: string;
}

export interface BellProps extends Omit<ComponentPropsWithRef<"button">, "children"> {
  /** How many are unread. */
  count: number;
  /** Above this it says "99+". Default 99. */
  max?: number;
  /** `bell` is the button's name. Default "Notifications" or "Notifications, 3 unread". */
  labels?: { bell?: (count: number) => string };
  theme?: Theme;
}
