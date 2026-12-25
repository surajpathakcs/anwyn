import type { NotificationsLabels } from "./types";

export const WORDS: NotificationsLabels = {
  list: "Notifications",
  all: "All",
  unread: "Unread",
  markAll: "Mark all read",
  markRead: "Mark as read",
  unreadDot: "Unread",
  remove: "Remove",
  removed: "Removed",
  undo: "Undo",
  fresh: (count) => `${count} new`,
  earlier: (count) => `${count} earlier`,
  hide: "Hide earlier",
  older: "Show older",
  loading: "Loading…",
  today: "Today",
  yesterday: "Yesterday",
  readFailed: "Couldn’t mark that as read.",
  removeFailed: "Couldn’t remove that. It’s back.",
  olderFailed: "Couldn’t load older ones.",
};
