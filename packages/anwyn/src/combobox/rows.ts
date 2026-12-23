// The rows of the list, and which of them the keys land on. Pure.
import { isTaken, rank } from "./match";
import type { ComboboxOption } from "./types";

export interface Row {
  option: ComboboxOption;
  /** The row that offers a new one. */
  create: boolean;
  chosen: boolean;
  disabled: boolean;
}

interface Source {
  options: readonly ComboboxOption[];
  values: readonly string[];
  query: string;
  /** Someone else does the searching: the options are taken as they come. */
  searched: boolean;
  /** No more can be chosen. */
  full: boolean;
  /** What the offer of a new one says. Without it, none is made. */
  add?: (text: string) => string;
}

export function rowsOf({ options, values, query, searched, full, add }: Source): Row[] {
  const rows = (searched ? options : rank(options, query)).map((option) => {
    const chosen = values.includes(option.value);
    return { option, create: false, chosen, disabled: !!option.disabled || (full && !chosen) };
  });
  const fresh = query.trim();
  if (add && fresh && !isTaken(options, fresh)) {
    rows.push({ option: { value: "", label: add(fresh) }, create: true, chosen: false, disabled: full });
  }
  return rows;
}

/** `by` places on from `at`, over the disabled ones, stopping at the ends. -1: there's nowhere to be. */
export function step(rows: readonly { disabled: boolean }[], at: number, by: number): number {
  const open = rows.flatMap((row, index) => (row.disabled ? [] : [index]));
  if (open.length === 0) return -1;
  if (at < 0) return by > 0 ? open[0] : open[open.length - 1];
  const here = open.indexOf(at);
  return open[Math.max(0, Math.min(open.length - 1, here + by))];
}
