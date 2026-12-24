import type { BreadcrumbsLabels } from "./types";

export const LABELS: BreadcrumbsLabels = {
  more: (count) => (count === 1 ? "1 more page" : `${count} more pages`),
};
