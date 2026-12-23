import { clamp } from "../internal/math";

/** Where the selection starts and ends. One cell is `[i, i + 1]`; the place after the last digit is `[n, n]`. */
export type Range = readonly [start: number, end: number];

/** Only the digits, at most `length`. Full-width, Arabic and Persian digits become 0 to 9. */
export function clean(text: string, length: number): string {
  return text
    .normalize("NFKC")
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/[^0-9]/g, "")
    .slice(0, length);
}

/** A caret before a digit takes hold of that digit, so typing replaces it rather than pushing the rest along. */
export function hold(start: number, end: number, filled: number): Range {
  const from = clamp(start, 0, filled);
  const to = clamp(end, from, filled);
  return from === to && from < filled ? [from, from + 1] : [from, to];
}

/** Pastes over what's there. A whole code replaces everything, wherever the caret is. */
export function paste(code: string, text: string, [start, end]: Range, length: number): { code: string; at: number } {
  const digits = clean(text, length);
  if (digits.length === length) return { code: digits, at: length };
  const rest = code.slice(Math.max(end, start + digits.length));
  const next = clean(code.slice(0, start) + digits + rest, length);
  return { code: next, at: Math.min(start + digits.length, next.length) };
}

/** Where a key takes the caret, or null if the key isn't about moving. */
export function moveCaret(key: string, at: number, filled: number): number | null {
  if (key === "ArrowLeft") return Math.max(0, at - 1);
  if (key === "ArrowRight") return Math.min(filled, at + 1);
  if (key === "Home") return 0;
  if (key === "End") return filled;
  return null;
}

/** The first place where two codes differ. */
export function firstChange(before: string, after: string): number {
  let i = 0;
  while (i < after.length && before[i] === after[i]) i++;
  return i;
}
