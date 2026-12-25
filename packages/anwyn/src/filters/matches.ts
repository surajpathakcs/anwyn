// Whether a row passes the filters, for lists that are filtered in the page. Pure.
import { plain } from "../internal/day-words";
import { isDay, makeDay } from "../internal/days";
import { find } from "../internal/find";
import type { Filter } from "./types";
import { SEARCH, listOf } from "./verbs";

/** What's in a row under the field's own name. */
const own = (row: unknown, field: string): unknown =>
  typeof row === "object" && row !== null && Object.hasOwn(row, field)
    ? (row as Record<string, unknown>)[field]
    : undefined;

function wordsOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return Array.isArray(value) ? value.map(wordsOf).join(" ") : "";
}

const numberOf = (value: unknown): number =>
  typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;

/** The day it falls on, where the visitor is. "" if it isn't one. */
function dayOf(value: unknown): string {
  if (typeof value === "string" && isDay(value)) return value;
  if (!(value instanceof Date) && typeof value !== "string" && typeof value !== "number") return "";
  const date = new Date(value);
  return makeDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

function passes(found: unknown, { is, value }: Filter): boolean {
  if (value === null) return (is === "not") !== Boolean(found);
  const wanted = listOf(value);
  // Nothing is asked for yet.
  if (wanted.length === 0) return true;
  const [first, last = first] = wanted;

  if (Array.isArray(value) && is !== "between") {
    const isIn = (Array.isArray(found) ? found : [found]).some((one) => wanted.includes(wordsOf(one)));
    return isIn !== (is === "not");
  }
  const number = numberOf(found);
  const day = dayOf(found);
  const text = plain(wordsOf(found));
  switch (is) {
    case "has":
      return text.includes(plain(String(first).trim()));
    case "lacks":
      return !text.includes(plain(String(first).trim()));
    case "least":
      return number >= Number(first);
    case "most":
      return number <= Number(first);
    case "before":
      return day !== "" && day < String(first);
    case "after":
      return day !== "" && day > String(first);
    case "between":
      if (typeof first === "number") return number >= first && number <= Number(last);
      return day !== "" && day >= first && day <= String(last);
    default: {
      const same =
        typeof first === "number" ? number === first : isDay(first) ? day === first : text === plain(first.trim());
      return same !== (is === "not");
    }
  }
}

/**
 * Whether a row passes them all. `valueOf` says what a row has for a field, if that isn't under the field's own name.
 * For the search box it's asked for the field "", and may give all the text there is to search: without that it's
 * everything in the row that's text or a number.
 */
export function matches<Row>(
  row: Row,
  filters: readonly Filter[],
  valueOf: (row: Row, field: string) => unknown = own,
): boolean {
  return filters.every((filter) => {
    if (filter.field !== SEARCH) return passes(valueOf(row, filter.field), filter);
    const all = valueOf(row, SEARCH) ?? (typeof row === "object" && row !== null ? Object.values(row) : row);
    return find([wordsOf(all)], wordsOf(filter.value), (text) => text).length > 0;
  });
}
