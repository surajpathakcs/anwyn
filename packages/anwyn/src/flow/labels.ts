import type { FlowLabels } from "./types";

const words: FlowLabels = {
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Show all of it",
  join: (title) => `Join ${title} to another step`,
  joining: "Choose the step it goes to. Escape stops.",
  joined: (from, to) => `Joined ${from} to ${to}`,
  remove: (title) => `Remove ${title}`,
  removeLine: (from, to) => `Remove the line from ${from} to ${to}`,
  goesTo: (titles) => `Goes to ${titles}`,
  status: { waiting: "waiting", running: "running", done: "done", failed: "failed" },
};

export const labelsOf = (own?: Partial<FlowLabels>): FlowLabels => ({ ...words, ...own });
