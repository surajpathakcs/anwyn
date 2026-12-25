// Finds options by what's typed, and remembers it: every key press and every row that's drawn asks again.
import { find } from "../internal/find";
import type { FilterOption } from "./types";

interface Search {
  text: string;
  before: string;
  found: readonly FilterOption[];
}
const known = new WeakMap<readonly FilterOption[], Search[]>();
/** Searches remembered for one list. */
const MOST = 4;

/** Those the text finds. `before` is read as if it stood before each name. */
export function lookUp(options: readonly FilterOption[], text: string, before = ""): readonly FilterOption[] {
  if (text === "") return options;
  const past = known.get(options) ?? [];
  const alike = past.filter((one) => one.before === before && text.startsWith(one.text));
  const same = alike.find((one) => one.text === text);
  if (same) return same.found;
  // One more letter only finds fewer. Taken from the whole list, for its order.
  const wider = alike.at(0) && new Set(alike[0].found);
  const left = wider ? options.filter((one) => wider.has(one)) : options;
  const found = find(left, text, ({ label }) => (before ? `${before} ${label}` : label));
  known.set(options, [{ text, before, found }, ...past].slice(0, MOST));
  return found;
}

/** Those of an answer that can be shown. The rest is whatever the app's server came up with. */
export function usable(answer: readonly unknown[]): FilterOption[] {
  const seen = new Set<string>();
  return answer.flatMap((one) => {
    const { value, label, count } = (one ?? {}) as Partial<Record<keyof FilterOption, unknown>>;
    if (typeof value !== "string" || typeof label !== "string" || seen.has(value)) return [];
    seen.add(value);
    return [typeof count === "number" ? { value, label, count } : { value, label }];
  });
}
