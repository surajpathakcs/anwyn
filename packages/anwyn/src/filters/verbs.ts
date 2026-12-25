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

/** The same for the same filters, however they came to be. */
export const keyOf = (filters: readonly Filter[]): string =>
  JSON.stringify(filters.map(({ id, field, is, value }) => [id, field, is, value]));

/** The same whatever their ids are: an app that keeps them in the address gives them new ones. */
export const contentOf = (filters: readonly Filter[]): string => keyOf(filters.map((one) => ({ ...one, id: "" })));

/** An id for a new filter that none of these has. */
export function freshId(field: string, taken: readonly Filter[]): string {
  const ids = new Set(taken.map(({ id }) => id));
  for (let n = 1; ; n++) if (!ids.has(`${field}-${n}`)) return `${field}-${n}`;
}
