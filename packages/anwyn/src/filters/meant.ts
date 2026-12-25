// A sentence that was typed: a field by its label, how it's meant if that's said, and a value. Pure.
import { localToday } from "../internal/day-context";
import { plain } from "../internal/day-words";
import { readDay } from "./day";
import { ends } from "./draft";
import { lookUp } from "./lookup";
import { readNumber } from "./number";
import type { Offer } from "./offers";
import type { Tongue } from "./sentence";
import type { FilterField, FilterValue, FilterVerb } from "./types";
import { verbsOf } from "./verbs";

const wordsIn = (text: string): string[] => text.trim().split(/\s+/).filter(Boolean);

/** What follows these words, or null if the text doesn't start with them. */
function after(text: readonly string[], start: readonly string[]): readonly string[] | null {
  const isStart = start.length > 0 && start.every((word, i) => plain(text[i] ?? "") === plain(word));
  return isStart ? text.slice(start.length) : null;
}

/** The number, if nothing else is said: "80", "£80", "80k", or with the field's own unit. */
export function numberIn(text: string, field: FilterField, locale: string): number | null {
  const unit = field.kind === "number" ? field.unit : undefined;
  const letters = (of: string): string => (plain(of).match(/\p{L}+/gu) ?? []).join("");
  return ["", "k", letters(unit ?? "")].includes(letters(text)) ? readNumber(text, locale, unit) : null;
}

/** The verb the text starts with, the longest there is, and what follows. "at least" does for "is at least". */
function verbIn(
  text: readonly string[],
  field: FilterField,
  { labels }: Tongue,
): { is: FilterVerb; rest: readonly string[] } | null {
  const be = wordsIn(labels.verb("is", "choice"));
  const all = verbsOf(field.kind).flatMap((is) => {
    const words = wordsIn(labels.verb(is, field.kind));
    return [words, after(words, be) ?? []].flatMap((said) => {
      const rest = after(text, said);
      return rest ? [{ is, rest }] : [];
    });
  });
  return all.sort((a, b) => a.rest.length - b.rest.length).at(0) ?? null;
}

/** The value, or the two of a "between", for a kind that has no list. */
function valueIn(text: readonly string[], field: FilterField, is: FilterVerb, tongue: Tongue): FilterValue | undefined {
  const read = (words: readonly string[]): string | number | null => {
    const said = words.join(" ");
    if (field.kind === "number") return numberIn(said, field, tongue.locale);
    if (field.kind === "date") return readDay(said, tongue.days, localToday());
    return said || null;
  };
  if (is !== "between") return read(text) ?? undefined;
  const at = text.findIndex((word) => plain(word) === plain(tongue.labels.and));
  if (at < 0) return undefined;
  const [low, high] = [read(text.slice(0, at)), read(text.slice(at + 1))];
  return low === null || high === null ? undefined : ends(low, high);
}

/** The filters the text says in so many words. A field's label comes first in it, whole. */
export function meantBy(fields: readonly FilterField[], text: string, tongue: Tongue, most: number): Offer[] {
  const all = wordsIn(text);
  return fields.flatMap((field): Offer[] => {
    const said = after(all, wordsIn(field.label));
    if (!said || said.length === 0) return [];
    const verb = verbIn(said, field, tongue);
    if (field.kind === "yes")
      return verb?.rest.length === 0 ? [{ kind: "whole", field, is: verb.is, value: null }] : [];
    const is = verb?.is ?? verbsOf(field.kind)[0];
    const rest = verb?.rest ?? said;
    if (rest.length === 0) return [];
    if (field.kind === "choice") {
      const words = rest.join(" ");
      if (typeof field.options === "function") return [{ kind: "look", field, is, text: words }];
      return lookUp(field.options, words)
        .slice(0, most)
        .map(({ value }) => ({ kind: "whole", field, is, value: [value] }));
    }
    const value = valueIn(rest, field, is, tongue);
    return value === undefined ? [] : [{ kind: "whole", field, is, value }];
  });
}
