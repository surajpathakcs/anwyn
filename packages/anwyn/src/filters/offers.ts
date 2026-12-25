// What the first list offers for typed text: fields, but also whole filters. Pure.
import { find } from "../internal/find";
import { readNumber } from "./number";
import type { Filter, FilterField } from "./types";

export type Offer =
  | { kind: "field"; field: FilterField }
  /** A filter that's ready. */
  | { kind: "whole"; field: FilterField; is: Filter["is"]; value: string | number }
  /** Goes on to that field, with the same text. */
  | { kind: "look"; field: FilterField };

/** No more than this many of one field's options. */
const EACH = 6;

const labelOf = ({ label }: { label: string }): string => label;

export function offersFor(fields: readonly FilterField[], text: string): Offer[] {
  const words = text.trim();
  if (!words) return fields.map((field) => ({ kind: "field", field }));
  const named = find(fields, words, labelOf);
  const whole: Offer[] = [];
  const looser: Offer[] = [];
  const number = readNumber(words);
  for (const field of fields) {
    if (field.kind === "choice") {
      if (typeof field.options === "function") {
        looser.push({ kind: "look", field });
        continue;
      }
      const byName = find(field.options, words, labelOf);
      // "room lo": the field's own name counts too, unless that's all that was typed.
      const byBoth = named.includes(field) ? [] : find(field.options, words, ({ label }) => `${field.label} ${label}`);
      for (const { value } of new Set([...byName, ...byBoth].slice(0, EACH)))
        whole.push({ kind: "whole", field, is: "is", value });
    } else if (field.kind === "text") looser.push({ kind: "whole", field, is: "has", value: words });
    else if (field.kind === "number" && number !== null && /^\P{L}*$/u.test(words))
      whole.push({ kind: "whole", field, is: "least", value: number });
  }
  return [...named.map((field): Offer => ({ kind: "field", field })), ...whole, ...looser];
}
