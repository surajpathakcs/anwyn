import type { ActivityLabels } from "./types";

export const LABELS: ActivityLabels = {
  day: (count, date) => `${count} on ${date}`,
  total: (count) => `${count} in all`,
  run: (days) => `Longest run ${days} ${days === 1 ? "day" : "days"}`,
  best: (day) => `Best day: ${day}`,
  none: "Nothing yet",
  less: "Less",
  more: "More",
  earlier: "Earlier",
  later: "Later",
};
