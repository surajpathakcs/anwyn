import type { MentionFieldLabels } from "./types";

export const words: MentionFieldLabels = {
  empty: "Nothing found",
  loading: "Looking…",
  failed: "That didn't work.",
  retry: "Try again",
  full: (name) => `No room for ${name}.`,
  results: (count) => (count === 1 ? "1 result" : `${count} results`),
  list: (label) => `${label}, names`,
};
