// Reads a number however it's typed, and writes it with its unit. Pure.

/** The number in the text, or null. Takes "£1,200", "1.234,5" and "80 %". */
export function readNumber(text: string): number | null {
  // "1e5" or "3pm4" isn't a number with its unit.
  if (/\d\p{L}+\d/u.test(text)) return null;
  const plain = text
    .normalize("NFKC")
    .replace(/[\s'’\p{Sc}\p{L}%]/gu, "")
    .replace(/^[−–]/, "-");
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(plain)) return null;
  // The last mark parts the decimals, unless it's there more than once or stands as thousands do.
  const at = Math.max(plain.lastIndexOf("."), plain.lastIndexOf(","));
  const mark = plain.charAt(at);
  const isDecimal =
    at >= 0 &&
    plain.indexOf(mark) === at &&
    (mark === "." || plain.includes(".") || !/^-?[1-9]\d{0,2},\d{3}$/.test(plain));
  const whole = (isDecimal ? plain.slice(0, at) : plain).replace(/[.,]/g, "");
  const read = Number(isDecimal ? `${whole || "0"}.${plain.slice(at + 1)}` : whole);
  return Number.isFinite(read) ? read : null;
}

export function writeNumber(value: number, unit: string | undefined, locale: string): string {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(value);
  if (!unit) return number;
  if (/^\p{Sc}/u.test(unit)) return value < 0 ? `-${unit}${number.replace(/^[^\d]*/u, "")}` : `${unit}${number}`;
  return unit === "%" ? `${number}%` : `${number} ${unit}`;
}
