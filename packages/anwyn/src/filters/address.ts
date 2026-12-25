// The filters in an address, and back: ?room=is.loft.garden&price=least.80&q=morag. Pure.
import { isDay } from "../internal/days";
import type { Filter, FilterField, FilterVerb } from "./types";
import { SEARCH, contentOf, listOf, verbsOf } from "./verbs";

const QUERY = "q";
/** Nobody reads a row of more, and an address can be made by anyone. */
const MOST = 100;

const guard = (part: string): string => part.replace(/_/g, "__").replace(/\./g, "_.");

/** Cut at each dot that isn't guarded. */
function cut(text: string): string[] {
  const parts = [""];
  for (let at = 0; at < text.length; at++) {
    if (text[at] === "_" && at + 1 < text.length) parts[parts.length - 1] += text[++at];
    else if (text[at] === ".") parts.push("");
    else parts[parts.length - 1] += text[at];
  }
  return parts;
}

/** Writes filters for the address bar, one entry for each. The search box is `q`. */
export function toSearchParams(filters: readonly Filter[]): URLSearchParams {
  const params = new URLSearchParams();
  for (const { field, is, value } of filters) {
    if (field === SEARCH) {
      if (typeof value === "string" && value.trim()) params.append(QUERY, value.trim());
    } else params.append(field, [is, ...listOf(value).map((part) => guard(String(part)))].join("."));
  }
  return params;
}

/** The value these parts make for the field, or undefined if they make none. */
function read(field: FilterField, is: FilterVerb, parts: string[]): Filter["value"] | undefined {
  if (field.kind === "yes") return parts.length === 0 ? null : undefined;
  if (field.kind === "choice") {
    const { options } = field;
    const known = (value: string): boolean =>
      typeof options === "function" || options.some((option) => option.value === value);
    const values = [...new Set(parts)].filter(known);
    return values.length > 0 ? values : undefined;
  }
  if (parts.length !== (is === "between" ? 2 : 1)) return undefined;
  if (field.kind === "text") return parts[0].trim() || undefined;
  if (field.kind === "date") {
    if (!parts.every(isDay)) return undefined;
    return is === "between" ? parts.sort() : parts[0];
  }
  const numbers = parts.map((part) => (/^-?\d+(\.\d+)?(e[+-]?\d+)?$/.test(part) ? Number(part) : NaN));
  if (!numbers.every(Number.isFinite)) return undefined;
  return is === "between" ? [Math.min(...numbers), Math.max(...numbers)] : numbers[0];
}

/**
 * Reads filters from an address. Whatever isn't a filter of these fields is left out: other entries, verbs that don't
 * go with the field, options there aren't, days that never were, and all after the first hundred. It never throws.
 */
export function fromSearchParams(params: Pick<URLSearchParams, "forEach">, fields: readonly FilterField[]): Filter[] {
  const found: Filter[] = [];
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  const known = new Map([...fields].reverse().map((field) => [field.id, field] as const));
  const add = (field: string, is: FilterVerb, value: Filter["value"]): void => {
    const key = contentOf([{ id: "", field, is, value }]);
    if (seen.has(key)) return;
    seen.add(key);
    const count = (counts.get(field) ?? 0) + 1;
    counts.set(field, count);
    found.push({ id: field === SEARCH ? "search" : `${field}-${count}`, field, is, value });
  };
  params.forEach((text, name) => {
    if (found.length >= MOST) return;
    const field = known.get(name);
    if (!field) {
      const words = text.trim();
      if (name === QUERY && words && !counts.has(SEARCH)) add(SEARCH, "has", words);
      return;
    }
    const [verb, ...parts] = cut(text);
    const is = verbsOf(field.kind).find((one) => one === verb);
    const value = is && read(field, is, parts);
    if (is && value !== undefined) add(field.id, is, value);
  });
  return found;
}
