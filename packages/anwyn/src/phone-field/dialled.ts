// A number as it's being typed: with or without its country, in any way of writing it. Pure.
import { digitOf, writer, type Edit, type Written } from "../internal/typed-text";
import { codeIn, countryOf, grouped, isWhole, longest, mainOf, ownerOf, sharing, type Country } from "./numbering";

export interface Dialled {
  /** The country it was chosen for, or whose code came with it. "" while nobody knows. */
  chosen: string;
  /** Just picked from the list, so it stays even if the digits say otherwise. */
  isPicked: boolean;
  /** Digits, with the 0 people put first at home if they did. Or from the plus on, while its country isn't clear. */
  typed: string;
}
/** Which countries the field takes. */
export type Allowed = (country: Country) => boolean;

/** No number has more digits than this, its country's code among them (E.164). */
const MOST = 15;

/** How they dial abroad, where it isn't 00. From the same source as the table. */
const ABROAD: Record<string, string | undefined> = {
  "1": "011",
  "61": "0011",
  "81": "010",
  "7": "810",
  "375": "810",
  "992": "810",
  "993": "810",
  "254": "000",
  "592": "001",
  "976": "001",
  "53": "119",
};

/** What comes after the plus, or after what stands for it, and how long that was. Null in a number without one. */
function abroad(typed: string, home: Country | undefined): { rest: string; length: number } | null {
  if (typed.startsWith("+")) return { rest: typed.slice(1), length: 1 };
  const own = home && ABROAD[home.code];
  const ways = own === undefined ? ["00"] : own.startsWith("00") ? [own] : [own, "00"];
  const way = ways.find((one) => typed.startsWith(one));
  return way === undefined ? null : { rest: typed.slice(way.length), length: way.length };
}

/** Parts what's only dialled at home from the number itself. */
function split(country: Country, typed: string): { trunk: string; national: string } {
  const { trunk } = country;
  // An 8 may also be how the number itself begins.
  const has = trunk !== "" && typed.startsWith(trunk) && (!trunk.startsWith("8") || typed.length > longest(country));
  return has ? { trunk, national: typed.slice(trunk.length) } : { trunk: "", national: typed };
}

/** From abroad some still write the 0, as in +44 (0)20. */
const withoutZero = (country: Country, typed: string): string =>
  country.trunk === "0" ? split(country, typed).national : typed;

export interface Reading {
  /** Whose it is. Undefined while nobody knows. */
  country: Country | undefined;
  national: string;
  trunk: string;
  /** The plus, or what stands for it, if that's still part of what's typed. */
  prefix: string;
  /** Whether it's a country the field takes. */
  isTaken: boolean;
}

export function understand({ chosen, isPicked, typed }: Dialled, allowed: Allowed): Reading {
  const home = countryOf(chosen);
  const away = abroad(typed, home);
  if (away) {
    const code = codeIn(away.rest);
    const country = code === undefined ? undefined : mainOf(code);
    const prefix = typed.slice(0, away.length);
    if (!country) return { country, national: away.rest, trunk: "", prefix, isTaken: true };
    const national = withoutZero(country, away.rest.slice(country.code.length));
    return { country: ownerOf(country, national), national, trunk: "", prefix, isTaken: false };
  }
  if (!home) return { country: home, national: typed, trunk: "", prefix: "", isTaken: true };
  const { trunk, national } = split(home, typed);
  const owner = isPicked ? home : ownerOf(home, national);
  return { country: allowed(owner) ? owner : home, national, trunk, prefix: "", isTaken: true };
}

/** The whole number, as "+447400123456". "" if there is none yet. */
export function valueOf({ country, national, prefix }: Reading): string {
  if (!country) return prefix && national ? `+${national}` : "";
  return prefix || national ? `+${country.code}${national}` : "";
}

export const isComplete = ({ country, national, isTaken }: Reading): boolean =>
  country !== undefined && isTaken && isWhole(country, national);
export const isTooLong = ({ country, national }: Reading): boolean =>
  country !== undefined && national.length > longest(country);

/** The number as its country writes it. */
export function write(dialled: Dialled, reading: Reading): Written {
  const { country, national, trunk, prefix } = reading;
  const out = writer();
  const typeAll = (digits: string): void => Array.from(digits).forEach(out.type);
  typeAll(prefix);
  if (!country) {
    typeAll(national);
    return out.done();
  }
  if (prefix) {
    const { rest } = abroad(dialled.typed, countryOf(dialled.chosen)) ?? { rest: "" };
    typeAll(rest.slice(0, country.code.length));
    if (national) out.add(" ");
  }
  typeAll(trunk);
  if (trunk && trunk !== "0" && national) out.add(" ");
  for (const [mark, digits] of grouped(country, national)) {
    out.add(mark);
    typeAll(digits);
  }
  return out.done();
}

/** Takes the country out of the digits, once it's clear and the field takes it. */
function resolve(dialled: Dialled, allowed: Allowed): Dialled {
  const home = countryOf(dialled.chosen);
  const away = abroad(dialled.typed, home);
  const code = away ? codeIn(away.rest) : undefined;
  if (!away || code === undefined) return dialled;
  const main = mainOf(code);
  const national = main ? withoutZero(main, away.rest.slice(code.length)) : "";
  const whose = main && ownerOf(main, national);
  const found = [home?.code === code ? home : undefined, main, whose, ...sharing(code)].find(
    (one) => one && allowed(one),
  );
  return found
    ? { chosen: found.id, isPicked: false, typed: national }
    : // As it would be sent: a plus and the digits.
      { ...dialled, typed: `+${code}${national}` };
}

/** The digits in some text, and the plus if it begins with one. What follows an "ext." is no part of the number. */
function digitsIn(text: string): string {
  const bare = Array.from(text.replace(/[\s;,]*(?:ext|x|#)\D*\d+\s*$/i, "").normalize("NFKC"));
  const kept = bare.map((char) => (char === "+" ? char : (digitOf(char) ?? ""))).join("");
  return kept.slice(0, 1) + kept.slice(1).replaceAll("+", "");
}

/** Reads a number that arrives whole: pasted, filled in by the browser, or given by the app. */
export function read(text: string, chosen: string, allowed: Allowed): Dialled {
  const typed = digitsIn(text).slice(0, MOST + 5);
  const home = countryOf(chosen);
  if (home && !abroad(typed, home) && typed.startsWith(home.code)) {
    // Its own country's code without the plus, but only if it makes no sense otherwise.
    const { national } = split(home, typed.slice(home.code.length));
    if (!isWhole(home, split(home, typed).national) && isWhole(home, national)) {
      return { chosen, isPicked: false, typed: national };
    }
  }
  return resolve({ chosen, isPicked: false, typed }, allowed);
}

export interface Taken {
  dialled: Dialled;
  /** How many of the typed characters the caret stands after. */
  caret: number;
  /** The first character that couldn't be taken, if any. */
  refused: string | null;
}

/** People space their numbers as they type. That's done for them, so it's let past. */
const isSpacing = (char: string): boolean => /^[\s().\-/\u2010-\u2015]$/.test(char);

export function take(dialled: Dialled, edit: Edit, allowed: Allowed): Taken {
  const head = dialled.typed.slice(0, edit.start);
  const tail = dialled.typed.slice(edit.end);
  const isTyped = Array.from(edit.text).length === 1;
  let text = digitsIn(edit.text);
  let refused = edit.text && text === "" && !(isTyped && isSpacing(edit.text)) ? Array.from(edit.text)[0] : null;
  if (text.startsWith("+") && (head !== "" || tail.startsWith("+"))) {
    if (isTyped) [text, refused] = ["", edit.text];
  }

  const isWholeNumber = !isTyped && (head + tail === "" || text.startsWith("+") || abroad(text, undefined) !== null);
  if (isWholeNumber && text.length > 3) {
    const next = read(edit.text, dialled.chosen, allowed);
    return { dialled: next, caret: next.typed.length, refused };
  }

  const home = countryOf(dialled.chosen);
  const isAway = head.startsWith("+") || text.startsWith("+") || tail.startsWith("+");
  // The plus isn't a digit, and the 0 put first at home isn't sent.
  const extra = isAway ? 1 : home ? split(home, head + text + tail).trunk.length - home.code.length : 0;
  const room = MOST + extra - head.length - tail.length;
  if (text.length > room) {
    refused ??= text[Math.max(0, room)];
    text = text.slice(0, Math.max(0, room));
  }
  const typed = head + text + tail;
  if (typed === dialled.typed && edit.start === edit.end) return { dialled, caret: head.length, refused };
  const next = resolve({ chosen: dialled.chosen, isPicked: false, typed }, allowed);
  // What was taken away stood before the caret.
  return { dialled: next, caret: Math.max(0, head.length + text.length - (typed.length - next.typed.length)), refused };
}

/** Without what's only dialled at home, since the code stands before it. */
export function settle(dialled: Dialled): Dialled {
  const home = countryOf(dialled.chosen);
  if (!home || abroad(dialled.typed, home)) return dialled;
  const { trunk, national } = split(home, dialled.typed);
  return trunk && national ? { ...dialled, typed: national } : dialled;
}
