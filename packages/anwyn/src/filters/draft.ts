// The filter being written in the list: what's known of it so far, and what each choice makes of it. Pure.
import { typeNumber } from "./number";
import type { Filter, FilterField, FilterValue, FilterVerb } from "./types";
import { asksVerb, freshId, listOf, verbsOf } from "./verbs";

export type Part = "field" | "verb" | "value";

export interface Draft {
  id: string;
  /** False when it was opened from a word of a filter that's there already. */
  isNew: boolean;
  /** Where it goes among the others. */
  index: number;
  /** The word it was opened by. Null: the button that adds. */
  origin: { id: string; part: Part } | null;
  field: string | null;
  is: FilterVerb | null;
  step: Part;
  /** The first end of a "between", once it's chosen. */
  low: string | number | null;
  text: string;
  /** Goes up with every step, for what has to happen once at each. */
  turn: number;
}

/** One verb's value may do for another. */
const shapeOf = (is: FilterVerb): string => (is === "between" ? "two" : "one");

export function start(filters: readonly Filter[], text = ""): Draft {
  return {
    id: "",
    isNew: true,
    index: filters.length,
    origin: null,
    field: null,
    is: null,
    step: "field",
    low: null,
    text,
    turn: 0,
  };
}

/** What stands in the line when a value is asked for that was given before. */
export function textOf(field: FilterField, value: FilterValue | undefined, locale: string, end = 0): string {
  if (field.kind !== "text" && field.kind !== "number") return "";
  const all = listOf(value);
  if (all.length === 0) return "";
  const one = all[Math.min(end, all.length - 1)];
  return typeof one === "number" ? typeNumber(one, locale) : one;
}

/** `text` stands in the line at once. */
export function reopen(filters: readonly Filter[], filter: Filter, part: Part, text: string): Draft {
  return {
    id: filter.id,
    isNew: false,
    index: filters.indexOf(filter),
    origin: { id: filter.id, part },
    field: filter.field,
    is: filter.is,
    step: part,
    low: null,
    text,
    turn: 0,
  };
}

/** Goes on with this field. A choice that's there already is added to: two of them would let nothing through. */
export function withField(draft: Draft, field: FilterField, filters: readonly Filter[], text = ""): Draft {
  const turn = draft.turn + 1;
  const isSame = !draft.isNew && draft.field === field.id;
  const there =
    draft.isNew && (field.kind === "choice" || field.kind === "yes")
      ? filters.find((one) => one.field === field.id && (field.kind === "yes" || one.is === "is"))
      : undefined;
  const is = isSame ? draft.is : there ? there.is : asksVerb(field.kind) ? null : verbsOf(field.kind)[0];
  return {
    ...draft,
    id: draft.isNew ? (there?.id ?? freshId(field.id, filters)) : draft.id,
    index: there ? filters.indexOf(there) : draft.isNew ? filters.length : draft.index,
    field: field.id,
    is,
    step: is === null || field.kind === "yes" ? "verb" : "value",
    low: null,
    text,
    turn,
  };
}

/** What the verb makes of a filter that's there: a whole one, or undefined if its value has to be chosen again. */
export function reworded(filter: Filter | undefined, field: FilterField, is: FilterVerb): Filter | undefined {
  if (field.kind === "yes") return { id: filter?.id ?? "", field: field.id, is, value: null };
  if (filter?.field !== field.id || listOf(filter.value).length === 0) return undefined;
  return shapeOf(filter.is) === shapeOf(is) ? { ...filter, is } : undefined;
}

/** The values with this one, or without it if it was there. */
export function toggled(value: FilterValue | undefined, one: string): string[] {
  const all = listOf(value).map(String);
  return all.includes(one) ? all.filter((other) => other !== one) : [...all, one];
}

/** The two ends, the lower first. */
export function ends(a: string | number, b: string | number): FilterValue {
  if (typeof a === "number" && typeof b === "number") return a <= b ? [a, b] : [b, a];
  return [String(a), String(b)].sort();
}
