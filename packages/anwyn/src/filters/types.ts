import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** One of the things a choice can be. */
export interface FilterOption {
  value: string;
  label: string;
  /** How many there are of it, shown after its name. */
  count?: number;
}

/** What can be filtered by, and what kind of thing it is. */
export type FilterField = {
  /** Also its name in the address. */
  id: string;
  label: string;
  /** Before its name, in the list and in the row. */
  icon?: ReactNode;
} & (
  | {
      kind: "choice";
      /** All of them, or a function that finds them. Its signal is aborted when the answer is no longer wanted. */
      options: readonly FilterOption[] | ((query: string, signal: AbortSignal) => Promise<readonly FilterOption[]>);
    }
  | { kind: "text" }
  | {
      kind: "number";
      /** A currency sign goes before the number, anything else after it. */
      unit?: string;
    }
  | { kind: "date" }
  | { kind: "yes" }
);
export type FilterKind = FilterField["kind"];

/**
 * How the value is meant. "is" goes with any kind, "not" with "choice" and "yes", "has" and "lacks" with "text", "least"
 * and "most" with "number", "before" and "after" with "date", "between" with both of those, its ends included.
 */
export type FilterVerb = "is" | "not" | "has" | "lacks" | "least" | "most" | "before" | "after" | "between";

/**
 * A choice's value is a list, a "between" has two, "yes" has null. Days are written "2026-12-23". What's in the search
 * box is a filter too: its field is "", its verb "has".
 */
export type FilterValue = string | number | readonly string[] | readonly [number, number] | null;

export interface Filter {
  /** Its own, unlike any other in the list. */
  id: string;
  field: string;
  is: FilterVerb;
  value: FilterValue;
}

/** Every word it shows or says. */
export interface FiltersLabels {
  /** Names the row. Default "Filters". */
  row: string;
  /** Default "Add filter". */
  add: string;
  /** Default "Clear". */
  clear: string;
  /** Default "Undo". */
  undo: string;
  /** Names the search box. Default "Search". */
  search: string;
  /** Names the cross in the search box. Default "Clear the search". */
  clearSearch: string;
  /** The word between the field and the value. */
  verb: (verb: FilterVerb, kind: FilterKind) => string;
  /** Between the last two of several choices. Default "or". */
  or: string;
  /** Between the two ends. Default "and". */
  and: string;
  /** For choices there's no room to name. Default "3 more". */
  others: (count: number) => string;
  /** In the empty search line of the list. Default "A field or a value". */
  find: string;
  /** The same, once the field is known. Default "Find". */
  findIn: (field: string) => string;
  /** Where words are typed. Default "Some words". */
  words: string;
  /** Where a number is typed. Default "A number". */
  number: string;
  /** Offers to look for what's typed in a field that has to ask for its options. */
  lookIn: (text: string, field: string) => string;
  /** Default "Back". */
  back: string;
  /** Closes the sheet on a phone. Default "Done". */
  done: string;
  /** Names a filter's cross. Default "Remove Room is Loft". */
  remove: (sentence: string) => string;
  /** Default "Nothing found". */
  empty: string;
  /** Default "Looking…". */
  loading: string;
  /** Default "That didn't work." */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Previous month". */
  previous: string;
  /** Default "Next month". */
  next: string;
  /** Said when a list has been found. */
  results: (count: number) => string;
  /** Said when the last filter is about to go. */
  marked: (sentence: string) => string;
  /** Said when a filter has gone. */
  removed: (sentence: string) => string;
  /** Said when all have. */
  cleared: (count: number) => string;
}

export interface FiltersProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue" | "onChange"> {
  /** What can be filtered by, in the order it's offered. */
  fields: readonly FilterField[];
  /** The filters, if you keep track of them yourself. */
  value?: readonly Filter[];
  /** The filters to start with. Default none. */
  defaultValue?: readonly Filter[];
  /** Called with all of them when one is added, changed or removed. Never with one that's half written. */
  onValueChange?: (value: Filter[]) => void;
  /** A search box first in the row. What's typed is a filter whose field is "". Default false. */
  search?: boolean;
  /** How days and numbers are written, such as "en-US". Default: the page's `lang`, else "en-GB". */
  locale?: string;
  /** Any of the words it shows or says. */
  labels?: Partial<FiltersLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
