import type { TagFieldLabels } from "./types";

const count = (tags: readonly string[]): string => (tags.length === 1 ? tags[0] : String(tags.length));

export const words: TagFieldLabels = {
  tags: (label) => `${label}, tags`,
  remove: (tag) => `Remove ${tag}`,
  added: (tags) => `${count(tags)} added`,
  removed: (tags) => `${count(tags)} removed`,
  marked: (tag) => `${tag}. Again to remove it.`,
  twice: (tag) => `${tag} is already here`,
  full: (max) => `No more than ${max}.`,
  required: "Please add at least one.",
  walk: "The arrow keys go to the tags.",
  change: "Enter changes it, Delete removes it.",
  results: (count) => (count === 1 ? "1 suggestion" : `${count} suggestions`),
};
