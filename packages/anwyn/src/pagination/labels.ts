import type { PaginationLabels } from "./types";

export const LABELS: PaginationLabels = {
  previous: "Previous page",
  next: "Next page",
  page: (page) => `Page ${page}`,
  jump: (from, to) => `Go to a page, ${from} to ${to}`,
  of: (pages) => `of ${pages}`,
  now: (page, pages) => `Page ${page} of ${pages}`,
  failed: (page) => `Page ${page} didn't load`,
};
