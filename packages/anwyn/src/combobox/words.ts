import type { ComboboxLabels } from "./types";

export const WORDS: ComboboxLabels = {
  empty: "Nothing found",
  results: (count) => (count === 1 ? "1 result" : `${count} results`),
  add: (text) => `Add "${text}"`,
  remove: (label) => `Remove ${label}`,
  clear: "Clear",
  open: "Show choices",
  chosen: (label) => `${label}, chosen`,
  removed: (label) => `${label} removed`,
  added: (label) => `${label} added`,
  required: "Please choose something.",
};
