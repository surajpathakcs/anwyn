import type { ResizableLabels } from "./types";

export const LABELS: ResizableLabels = {
  edge: (before, after) => `Between ${before} and ${after}`,
  size: (pane, percent) => `${pane} ${percent}%`,
  collapsed: (pane) => `${pane} folded away`,
};
