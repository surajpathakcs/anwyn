// A filter in words. Pure.
import type { Words } from "../internal/day-words";
import { isDay } from "../internal/days";
import { writeNumber } from "./number";
import type { Filter, FilterField, FiltersLabels } from "./types";
import { listOf } from "./verbs";

export interface Tongue {
  labels: FiltersLabels;
  locale: string;
  days: Words;
  /** What an option is called. The option itself may not have been found yet. */
  nameOf: (field: FilterField, value: string) => string;
}

/** More choices than this aren't all named. */
const MOST = 3;

export interface Sentence {
  field: string;
  verb: string;
  /** "" if it has none, or none yet. */
  value: string;
  whole: string;
}

export function writeOne(value: string | number, field: FilterField | undefined, tongue: Tongue): string {
  if (typeof value === "number" || field?.kind === "number") {
    const number = Number(value);
    const unit = field?.kind === "number" ? field.unit : undefined;
    return Number.isFinite(number) ? writeNumber(number, unit, tongue.locale) : String(value);
  }
  if (field?.kind === "date" && isDay(value)) return tongue.days.field(value);
  return field?.kind === "choice" ? tongue.nameOf(field, value) : value;
}

/** `field` is undefined if the app has no such field any more. It's still a filter, so it's still shown. */
export function write(filter: Omit<Filter, "id">, field: FilterField | undefined, tongue: Tongue): Sentence {
  const { labels } = tongue;
  const all = listOf(filter.value).map((one) => writeOne(one, field, tongue));
  const isPair = filter.is === "between";
  const shown = isPair || all.length <= MOST ? all : [...all.slice(0, MOST - 1), labels.others(all.length - MOST + 1)];
  const joint = ` ${isPair ? labels.and : labels.or} `;
  const value = shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")}${joint}${shown.at(-1) ?? ""}`;
  const verb = labels.verb(filter.is, field?.kind ?? (filter.value === null ? "yes" : "choice"));
  const name = field?.label ?? filter.field;
  return { field: name, verb, value, whole: [name, verb, value].filter(Boolean).join(" ") };
}
