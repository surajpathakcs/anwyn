// Reads a number typed the way a locale writes it.

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const blank = /[\s\u061c\u200e\u200f]/g;

/** The number, null for nothing typed, or undefined for something that isn't a number. */
export function parseNumber(
  text: string,
  locale: string,
  options: Intl.NumberFormatOptions = {},
): number | null | undefined {
  if (!text.trim()) return null;
  const plain = new Intl.NumberFormat(locale, { useGrouping: true, maximumFractionDigits: 1 });
  const marks = plain.formatToParts(-1234567.8);
  const mark = (type: Intl.NumberFormatPartTypes, or: string): string =>
    marks.find((part) => part.type === type)?.value ?? or;
  const group = mark("group", ",").replace(blank, "");
  const decimal = mark("decimal", ".");
  const minus = mark("minusSign", "-").replace(blank, "");

  let rest = text;
  const digit = new Intl.NumberFormat(locale, { useGrouping: false });
  for (let n = 0; n < 10; n++) rest = rest.replaceAll(digit.format(n), String(n));
  // Currency codes, unit names and the like, as this format writes them.
  const styled = new Intl.NumberFormat(locale, options);
  for (const n of [1, 2.5, 11]) {
    for (const part of styled.formatToParts(n)) {
      if (["currency", "unit", "percentSign", "literal"].includes(part.type) && part.value.trim()) {
        rest = rest.replaceAll(part.value.trim(), "");
      }
    }
  }
  rest = rest.replace(/[\p{Sc}%]/gu, "").replace(blank, "");
  if (minus) rest = rest.replaceAll(minus, "-");
  rest = rest.replace(/\u2212/g, "-").replace(/^\((.*)\)$/, "-$1");
  // Swiss marks are typed with a straight apostrophe.
  if (group === "\u2019") rest = rest.replaceAll("'", group);

  const parts = rest.split(decimal);
  if (parts.length > 2) return undefined;
  const whole = parts[0];
  const fraction = parts.length === 2 ? parts[1] : undefined;
  if (group && whole.includes(group)) {
    const grouped = new RegExp(`^[+-]?\\d{1,3}(${escape(group)}\\d{2,3})*${escape(group)}\\d{3}$`);
    if (!grouped.test(whole)) return undefined;
  }
  const number = (group ? whole.replaceAll(group, "") : whole) + (fraction === undefined ? "" : `.${fraction}`);
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(number)) return undefined;
  const found = Number(number);
  return options.style === "percent" ? Number((found / 100).toFixed((fraction?.length ?? 0) + 2)) : found;
}

/** Cuts a typed number to the places the format can show, so what is sent is what is read. */
export function tidy(n: number, locale: string, options: Intl.NumberFormatOptions = {}): number {
  const resolved = new Intl.NumberFormat(locale, options).resolvedOptions();
  const most = resolved.maximumFractionDigits;
  if (most === undefined || options.maximumSignificantDigits !== undefined) return n;
  const places = most + (options.style === "percent" ? 2 : 0);
  return options.notation === undefined || options.notation === "standard" ? Number(n.toFixed(places)) : n;
}
