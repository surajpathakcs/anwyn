// What the first list offers for typed text: fields, but also whole filters. Pure.
import { localToday } from "../internal/day-context";
import { find } from "../internal/find";
import { readDay } from "./day";
import { lookUp } from "./lookup";
import { meantBy, numberIn } from "./meant";
import type { Tongue } from "./sentence";
import type { Filter, FilterField, FilterVerb } from "./types";

export type Offer =
  | { kind: "field"; field: FilterField }
  /** A filter that's ready. */
  | { kind: "whole"; field: FilterField; is: FilterVerb; value: Filter["value"] }
  /** Goes on to that field, with this text. */
  | { kind: "look"; field: FilterField; is: FilterVerb; text: string };

/** No more than this many of one field's options. */
const EACH = 6;

/** What it is, whichever way it was found. */
export const offerKey = (offer: Offer): string =>
  JSON.stringify([offer.kind, offer.field.id, ...(offer.kind === "whole" ? [offer.is, offer.value] : [])]);

export function offersFor(fields: readonly FilterField[], text: string, tongue: Tongue): Offer[] {
  const words = text.trim();
  if (!words) return fields.map((field) => ({ kind: "field", field }));
  const named = find(fields, words, ({ label }) => label);
  const whole: Offer[] = [];
  const looser: Offer[] = [];
  const day = readDay(words, tongue.days, localToday());
  for (const field of fields) {
    if (field.kind === "choice") {
      if (typeof field.options === "function") {
        looser.push({ kind: "look", field, is: "is", text: words });
        continue;
      }
      const byName = lookUp(field.options, words).slice(0, EACH);
      // "room lo": the field's own name counts too, unless that's all that was typed, or there's enough.
      const isEnough = named.includes(field) || byName.length === EACH;
      const byBoth = isEnough ? [] : lookUp(field.options, words, field.label);
      for (const { value } of [...byName, ...byBoth].slice(0, EACH))
        whole.push({ kind: "whole", field, is: "is", value: [value] });
    } else if (field.kind === "text") looser.push({ kind: "whole", field, is: "has", value: words });
    else if (field.kind === "number") {
      const number = numberIn(words, field, tongue.locale);
      if (number !== null) whole.push({ kind: "whole", field, is: "least", value: number });
    } else if (field.kind === "date" && day) whole.push({ kind: "whole", field, is: "is", value: day });
  }
  const all = [
    ...meantBy(fields, words, tongue, EACH),
    ...named.map((field): Offer => ({ kind: "field", field })),
    ...whole,
    ...looser,
  ];
  // The same one may have been found twice.
  const seen = new Set<string>();
  return all.filter((offer) => {
    const key = offerKey(offer);
    return !seen.has(key) && seen.add(key);
  });
}
