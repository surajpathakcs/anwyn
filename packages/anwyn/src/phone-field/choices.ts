// The countries as they're listed: named, in order, and found by name, code or number. No React.
import { COUNTRIES, countryOf, type Country } from "./numbering";

export interface Choice {
  id: string;
  code: string;
  name: string;
  /** What else it can be found by. */
  also: string;
}

const namesIn = (locale: string, style: "long" | "short"): Intl.DisplayNames | null => {
  try {
    return new Intl.DisplayNames([locale], { type: "region", style });
  } catch {
    return null; // no such language
  }
};

/** What a country is called in that language. */
export const nameOf = (id: string, locale: string): string =>
  (namesIn(locale, "long") ?? namesIn("en", "long"))?.of(id) ?? id;

/** Every country the field takes, named in that language and in its order. */
export function choicesIn(locale: string, allowed: (country: Country) => boolean): Choice[] {
  const long = namesIn(locale, "long") ?? namesIn("en", "long");
  // "UK" and "US" are only known by these.
  const short = namesIn(locale, "short");
  const choices = COUNTRIES.filter(allowed).map(({ id, code }) => ({
    id,
    code,
    name: long?.of(id) ?? id,
    also: short?.of(id) ?? "",
  }));
  const order = new Intl.Collator(long?.resolvedOptions().locale);
  return choices.sort((a, b) => order.compare(a.name, b.name));
}

/** Without capitals, accents or marks. */
const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** 0 for just what was meant, more for less. Null: not found. */
function score({ id, code, name, also }: Choice, text: string, digits: string): number | null {
  if (digits) return code === digits ? 0 : code.startsWith(digits) || digits.startsWith(code) ? 1 : null;
  if (id.toLowerCase() === text || plain(also) === text) return 0;
  const label = plain(name);
  if (label.startsWith(text)) return 1;
  if (label.includes(` ${text}`)) return 2;
  return label.includes(text) ? 3 : null;
}

/** The ones that fit what was typed, the likeliest first. Digits look for a calling code, or a number that has one. */
export function search(choices: readonly Choice[], typed: string): Choice[] {
  const digits = /^[+\d\s().-]*\d[\d\s().-]*$/.test(typed) ? typed.replace(/\D/g, "").replace(/^00/, "") : "";
  const text = plain(typed);
  if (!text) return [...choices];
  return choices
    .map((choice) => ({ choice, score: score(choice, text, digits) }))
    .filter((found): found is { choice: Choice; score: number } => found.score !== null)
    .sort((a, b) => a.score - b.score)
    .map((found) => found.choice);
}

/** The favourites first, and only there. */
export function withFavourites(choices: readonly Choice[], favourites: readonly string[]): [Choice[], Choice[]] {
  const first = favourites.flatMap((id) => choices.find((choice) => choice.id === id) ?? []);
  return [first, choices.filter((choice) => !first.includes(choice))];
}

const regionOf = (tag: string, guess: boolean): string | undefined => {
  try {
    const locale = new Intl.Locale(tag);
    return (guess ? locale.maximize() : locale).region;
  } catch {
    return undefined; // not a language tag
  }
};

/** The country a page and its visitor are likeliest in: the one that's said outright, else the language's own. */
export function countryFrom(page: string, visitor: readonly string[]): string {
  const said = [page, ...visitor].map((tag) => regionOf(tag, false));
  const guessed = [page, ...visitor].map((tag) => regionOf(tag, true));
  return [...said, ...guessed].find((id) => id !== undefined && countryOf(id)) ?? "";
}
