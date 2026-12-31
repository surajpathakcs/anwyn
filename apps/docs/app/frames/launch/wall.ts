import type { Slug } from "@/content/pieces";

/** What hangs on the wall, column by column, top to bottom. "hero" is the button it all starts from. */
export const wall: (Slug | "hero")[][] = [
  ["gallery", "progress", "terminal", "avatar"],
  ["accordion", "upload", "activity", "trace", "breadcrumbs"],
  ["dock", "notifications", "event-calendar", "slider", "tooltip"],
  ["pie", "chat", "date-picker", "rating", "pagination"],
  ["stat", "table", "hero", "chart", "toggle-group"],
  ["booking", "select", "theme-switch", "code"],
  ["editor", "data-table", "tabs", "copy"],
  ["compare", "board", "alert", "color-picker"],
  ["sources", "badge", "panels", "questions"],
];

export const wider: Partial<Record<Slug, number>> = {
  "event-calendar": 860,
  board: 860,
  "data-table": 860,
  activity: 760,
  booking: 640,
  chart: 640,
};
