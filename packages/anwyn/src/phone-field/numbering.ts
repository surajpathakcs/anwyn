// How each country's numbers are made up: read from the table, and asked by code, length and first digits. Pure.
import { TABLE } from "./countries";

/** Numbers that begin like `lead` are written in groups of these sizes, each after its mark. */
interface Spacing {
  lead: string;
  groups: { mark: string; least: number; most: number }[];
}
export interface Country {
  /** Two letters, as in ISO 3166: "GB". */
  id: string;
  /** Its calling code, without the plus: "44". */
  code: string;
  /** Whether it's the one meant when several share the code. */
  isMain: boolean;
  /** Dialled first within the country, and left out from abroad: "0", or "" for none. */
  trunk: string;
  /** How many digits a number has after the code. */
  lengths: readonly number[];
  /** How its numbers begin, if others share its code. */
  lead: string;
  spacings: readonly Spacing[];
}

const readLengths = (text: string): number[] =>
  text.split(",").flatMap((part) => {
    const [from, to = from] = part.split("-").map(Number);
    return Array.from({ length: to - from + 1 }, (_, index) => from + index);
  });

function readSpacing(text: string): Spacing {
  const at = text.lastIndexOf(">");
  const groups = Array.from(text.slice(at + 1).matchAll(/(\D?)(\d+)(?::(\d+))?/g), ([, mark, least, most]) => ({
    mark,
    least: Number(least),
    most: Number((most as string | undefined) ?? least),
  }));
  return { lead: text.slice(0, at), groups };
}

function readLine(line: string): Country {
  const [id, code, trunk, lengths, lead, ...rest] = line.split(" ");
  const spacing = rest.join(" ");
  return {
    id,
    code: code.replace("*", ""),
    isMain: code.endsWith("*"),
    trunk: trunk === "-" ? "" : trunk,
    lengths: readLengths(lengths),
    lead: lead === "-" ? "" : lead,
    spacings: spacing ? spacing.split(";").map(readSpacing) : [],
  };
}

export const COUNTRIES: readonly Country[] = TABLE.trim().split("\n").map(readLine);
const byId = new Map(COUNTRIES.map((country) => [country.id, country]));
const byCode = new Map<string, Country[]>();
for (const country of COUNTRIES) byCode.set(country.code, [...(byCode.get(country.code) ?? []), country]);

export const countryOf = (id: string): Country | undefined => byId.get(id);
export const sharing = (code: string): readonly Country[] => byCode.get(code) ?? [];
export const mainOf = (code: string): Country | undefined =>
  sharing(code).find((country) => country.isMain) ?? sharing(code).at(0);
export const longest = (country: Country): number => Math.max(...country.lengths);

export const begins = (lead: string, digits: string): boolean => new RegExp(`^(?:${lead})`).test(digits);

/** The calling code `digits` begin with, once there are enough of them. No code is the beginning of another. */
export const codeIn = (digits: string): string | undefined =>
  [1, 2, 3].map((length) => digits.slice(0, length)).find((code) => byCode.has(code));

/** Google's own list says these are used by all of +1 alike: free, paid and personal numbers. */
const NOWHERE = "8(?:00|33|44|55|66|77|88)|900|5(?:00|2[125-9]|3[23]|44|66|77|88)";

/** Whose number it is, by its first digits; `chosen` if they don't tell. */
export function ownerOf(chosen: Country, national: string): Country {
  const others = sharing(chosen.code);
  if (others.length < 2) return chosen;
  const owner = others.find((country) => !country.isMain && country.lead && begins(country.lead, national));
  if (owner) return owner;
  // Every other place with +1 has area codes of its own, so the rest are the United States'.
  const isAmerican = chosen.code === "1" && national.length >= 3 && !begins(NOWHERE, national);
  return isAmerican ? (mainOf("1") ?? chosen) : chosen;
}

const spacingsOf = (country: Country): readonly Spacing[] =>
  country.spacings.length ? country.spacings : (mainOf(country.code)?.spacings ?? []);
const least = ({ groups }: Spacing): number => groups.reduce((sum, group) => sum + group.least, 0);
const most = ({ groups }: Spacing): number => groups.reduce((sum, group) => sum + group.most, 0);
const holds = (spacing: Spacing, length: number): boolean => least(spacing) <= length && length <= most(spacing);

/** Whether it's as long as such a number is. It says nothing about whether anyone has it. */
export function isWhole(country: Country, national: string): boolean {
  if (!country.lengths.includes(national.length)) return false;
  const like = spacingsOf(country).filter((spacing) => begins(spacing.lead, national));
  return like.length === 0 || like.some((spacing) => holds(spacing, national.length));
}

/** The digits in groups, each with the mark before it: [["", "20"], [" ", "7946"]]. */
export function grouped(country: Country, national: string): [mark: string, digits: string][] {
  const { length } = national;
  const like = spacingsOf(country).filter((spacing) => begins(spacing.lead, national));
  const whole = country.lengths.includes(length) ? like.find((spacing) => holds(spacing, length)) : undefined;
  const spacing = whole ?? like.find((spacing) => most(spacing) >= length);
  if (!spacing) return isWhole(country, national) ? [["", national]] : plainly(national);
  // As it will be when it's whole, so that no group changes on the way there.
  const goal = whole
    ? length
    : (country.lengths.find((one) => one >= length && holds(spacing, one)) ?? Math.max(length, most(spacing)));
  let spare = goal - least(spacing);
  let at = 0;
  const out: [string, string][] = [];
  for (const { mark, least, most } of spacing.groups) {
    const more = Math.max(0, Math.min(spare, most - least));
    spare -= more;
    const digits = national.slice(at, at + least + more);
    if (digits === "") break;
    out.push([mark, digits]);
    at += digits.length;
  }
  return out;
}

/** In threes, the last up to four: for a number that's like none we know. */
function plainly(national: string): [string, string][] {
  const out: [string, string][] = [];
  for (let at = 0; at < national.length;) {
    const size = national.length - at <= 4 ? 4 : 3;
    out.push([at ? " " : "", national.slice(at, at + size)]);
    at += size;
  }
  return out;
}
