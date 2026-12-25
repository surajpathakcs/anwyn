// Reads a number however it's typed, and writes it with its unit. Pure.

const isDigit = (code: number): boolean => /^\p{Nd}$/u.test(String.fromCodePoint(code));

/** Digits of any script as 0 to 9. A script has its ten in a row, so the value is how many come before. */
const inFigures = (text: string): string =>
  text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0) ?? 0;
    let before = 0;
    while (isDigit(code - before - 1)) before++;
    return String(before % 10);
  });

/** Whether the locale parts its decimals with a comma. */
const hasComma = (locale: string): boolean =>
  new Intl.NumberFormat(locale, { numberingSystem: "latn" }).format(1.5).includes(",");

/** The number in the text, or null. Takes "£1,200", "1.234,5", "80 %" and "80k", unless k is the unit. */
export function readNumber(text: string, locale: string, unit?: string): number | null {
  const all = inFigures(text.normalize("NFKC").trim())
    .replace(/٬/g, "")
    .replace(/٫/g, hasComma(locale) ? "," : ".");
  // "1e5" or "3pm4" isn't a number with its unit.
  if (/\d\p{L}+\d/u.test(all)) return null;
  const times = /\dk$/i.test(all) && unit?.toLowerCase() !== "k" ? 1000 : 1;
  const plain = all.replace(/[\s'’\p{Sc}\p{L}\p{Cf}%]/gu, "").replace(/^[−–]/, "-");
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(plain)) return null;
  // The last mark parts the decimals, unless it's there more than once, or stands as the locale's thousands do.
  const at = Math.max(plain.lastIndexOf("."), plain.lastIndexOf(","));
  const mark = plain.charAt(at);
  const isDecimal =
    at >= 0 &&
    plain.indexOf(mark) === at &&
    ((mark === ",") === hasComma(locale) || /[.,].*[.,]/.test(plain) || !/^-?[1-9]\d{0,2}[.,]\d{3}$/.test(plain));
  const whole = (isDecimal ? plain.slice(0, at) : plain).replace(/[.,]/g, "");
  const read = Number(isDecimal ? `${whole || "0"}.${plain.slice(at + 1)}` : whole);
  // Through its digits: 1.1 × 1000 isn't 1100.
  const number = times === 1 ? read : Number((read * times).toPrecision(15));
  return Number.isFinite(number) ? number : null;
}

/** As it would be typed: `readNumber` reads the same number from it. */
export const typeNumber = (value: number, locale: string): string =>
  new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20, numberingSystem: "latn" }).format(
    value,
  );

export function writeNumber(value: number, unit: string | undefined, locale: string): string {
  // A very small one isn't nothing.
  const isSmall = value !== 0 && Math.abs(value) < 0.001;
  const format = new Intl.NumberFormat(
    locale,
    isSmall ? { maximumSignificantDigits: 6 } : { maximumFractionDigits: 6 },
  );
  if (!unit) return format.format(value);
  if (/^\p{Sc}/u.test(unit)) return `${value < 0 ? "-" : ""}${unit}${format.format(Math.abs(value))}`;
  return unit === "%" ? `${format.format(value)}%` : `${format.format(value)} ${unit}`;
}
