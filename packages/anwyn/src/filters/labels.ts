import type { FilterKind, FiltersLabels, FilterVerb } from "./types";

const VERBS: Record<FilterVerb, string> = {
  is: "is",
  not: "is not",
  has: "contains",
  lacks: "doesn't contain",
  least: "is at least",
  most: "is at most",
  before: "is before",
  after: "is after",
  between: "is between",
};

function verb(is: FilterVerb, kind: FilterKind): string {
  if (kind === "yes") return is === "not" ? "is no" : "is yes";
  return VERBS[is];
}

export const WORDS: FiltersLabels = {
  row: "Filters",
  add: "Add filter",
  clear: "Clear",
  undo: "Undo",
  search: "Search",
  clearSearch: "Clear the search",
  verb,
  or: "or",
  and: "and",
  others: (count) => `${count} more`,
  find: "A field or a value",
  findIn: () => "Find",
  words: "Some words",
  number: "A number",
  lookIn: (text, field) => `Look for “${text}” in ${field}`,
  back: "Back",
  done: "Done",
  remove: (sentence) => `Remove ${sentence}`,
  empty: "Nothing found",
  loading: "Looking…",
  failed: "That didn't work.",
  retry: "Try again",
  previous: "Previous month",
  next: "Next month",
  results: (count) => (count === 1 ? "1 result" : `${count} results`),
  marked: (sentence) => `${sentence}. Backspace again removes it.`,
  removed: (sentence) => `${sentence}, removed`,
  cleared: (count) => (count === 1 ? "1 filter removed" : `${count} filters removed`),
};
