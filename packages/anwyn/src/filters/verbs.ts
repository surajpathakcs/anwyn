// Which verbs go with which kind of field, and what each needs after it. Pure.
import type { Filter, FilterKind, FilterVerb } from "./types";

/** The first is the one it starts with. */
const VERBS: Record<FilterKind, readonly FilterVerb[]> = {
  choice: ["is", "not"],
  text: ["has", "lacks", "is"],
  number: ["least", "most", "between", "is"],
  date: ["is", "after", "before", "between"],
  yes: ["is", "not"],
};

export const verbsOf = (kind: FilterKind): readonly FilterVerb[] => VERBS[kind];

/** Whether the verb is worth asking for. The others start with the likeliest, and it can be changed in the row. */
export const asksVerb = (kind: FilterKind): boolean => kind === "number" || kind === "date" || kind === "yes";

/** The field of the filter that holds what's in the search box. */
export const SEARCH = "";

/** A value as a list, whatever it was. */
export function listOf(value: Filter["value"] | undefined): readonly (string | number)[] {
  if (value === null || value === undefined || value === "") return [];
  return Array.isArray(value) ? (value as readonly (string | number)[]) : [value as string | number];
}

export const sameFilters = (a: readonly Filter[], b: readonly Filter[]): boolean => keyOf(a) === keyOf(b);

/** The same for the same filters, however they came to be. */
export const keyOf = (filters: readonly Filter[]): string =>
  JSON.stringify(filters.map(({ id, field, is, value }) => [id, field, is, value]));

/** An id for a new filter that none of these has. */
export function freshId(field: string, taken: readonly Filter[]): string {
  for (let n = 1; ; n++) {
    const id = `${field}-${n}`;
    if (!taken.some((one) => one.id === id)) return id;
  }
}
