// The shape of what's wanted, and what typing does to it. Pure.
//
// What was typed is kept bare: "123456". Each of its characters has a seat in the mask, the next one that can take it.
// Erase the b of "ab-1234" and the 1 can't take its seat, so the b's stays empty: "a_-1234".
import { digitOf, writer, type Edit, type Written } from "../internal/typed-text";

export type Kind = "digit" | "letter" | "either";
export interface Cell {
  /** What may be typed here. Null: the mask writes `char` itself. */
  kind: Kind | null;
  char: string;
}

const KINDS: Record<string, Kind | undefined> = { "9": "digit", a: "letter", "*": "either" };
/** Stands in a seat that was passed over. */
const GAP = "_";

export function readMask(mask: string): Cell[] {
  const cells: Cell[] = [];
  const chars = Array.from(mask);
  for (let i = 0; i < chars.length; i++) {
    const escaped = chars[i] === "\\" && i + 1 < chars.length;
    if (escaped) i++;
    cells.push({ kind: escaped ? null : (KINDS[chars[i]] ?? null), char: chars[i] });
  }
  return cells;
}

/** The character as it's kept: digits of any script, and wide ones, as 0 to 9. */
export const plainOf = (char: string): string => digitOf(char) ?? char.normalize("NFKC");

const isDigit = (char: string): boolean => /^\d$/.test(char);
const isLetter = (char: string): boolean => /^\p{L}$/u.test(char);
const fits = (kind: Kind | null, char: string): boolean =>
  (kind !== "letter" && kind !== null && isDigit(char)) || (kind !== "digit" && kind !== null && isLetter(char));

interface Seated {
  chars: string[];
  /** The cell each one has. */
  seats: number[];
}

/** Gives each character the next seat that takes it. One that finds none is left out. */
function seat(cells: readonly Cell[], chars: readonly string[]): Seated {
  const out: Seated = { chars: [], seats: [] };
  let next = 0;
  for (const char of chars) {
    const at = cells.findIndex((cell, index) => index >= next && fits(cell.kind, char));
    if (at < 0) continue;
    out.chars.push(char);
    out.seats.push(at);
    next = at + 1;
  }
  return out;
}

/** What of `plain` the mask can hold. */
export const held = (cells: readonly Cell[], plain: string): string => seat(cells, Array.from(plain)).chars.join("");

export interface Shape extends Written {
  /** Every seat is taken. */
  complete: boolean;
  /** The cells that are still to come, from this one on. */
  next: number;
}

/** `plain` written into the mask, as far as it goes. */
export function write(cells: readonly Cell[], plain: string): Shape {
  const { chars, seats } = seat(cells, Array.from(plain));
  const complete = chars.length > 0 && cells.filter((cell) => cell.kind).length === chars.length;
  const next = chars.length === 0 ? 0 : complete ? cells.length : seats[seats.length - 1] + 1;
  const out = writer();
  let taken = 0;
  cells.slice(0, next).forEach((cell, index) => {
    if (seats[taken] === index) out.type(chars[taken++]);
    else out.add(cell.kind ? GAP : cell.char);
  });
  const seatOne = cells.findIndex((cell) => cell.kind !== null);
  const first = cells.slice(0, Math.max(0, seatOne)).reduce((length, cell) => length + cell.char.length, 0);
  return { ...out.done(), first, complete, next };
}

/** What stands in the seats still to be taken. `drawn` is the mask as it should look, such as "MM/YY". */
export function guideOf(cells: readonly Cell[], next: number, drawn?: string): string {
  const own = Array.from(drawn ?? "");
  const blank = { digit: "0", letter: "A", either: "X" };
  return cells
    .slice(next)
    .map((cell, index) => own.at(next + index) ?? (cell.kind ? blank[cell.kind] : cell.char))
    .join("");
}

export interface Filled {
  plain: string;
  /** How many of its characters the caret stands after. */
  caret: number;
  /** The first character that couldn't be taken, if any. */
  refused: string | null;
}

/** Takes an edit in. What was there before stays, so a full mask takes no more. */
export function fill(cells: readonly Cell[], plain: string, edit: Edit): Filled {
  const was = Array.from(plain);
  const head = was.slice(0, edit.start);
  const tail = was.slice(edit.end);
  // Character by character, or "½" would become three.
  const text = Array.from(edit.text.normalize("NFC"));
  const isTyped = text.length === 1;
  let refused: string | null = null;
  /** The seat before which the mask's own characters have been gone past already. */
  let passed = -1;

  for (let i = 0; i < text.length; i++) {
    const from = (seat(cells, head).seats.at(-1) ?? -1) + 1;
    const found = cells.findIndex((cell, index) => index >= from && cell.kind !== null);
    const next = found < 0 ? cells.length : found;
    const own = cells.slice(from, next).map((cell) => cell.char);
    if (own.length && passed !== next && own.every((char, k) => char === text[i + k])) {
      passed = next;
      i += own.length - 1;
      continue;
    }
    const char = plainOf(text[i]);
    const isRoom = next < cells.length && fits(cells[next].kind, char);
    if (isRoom && seat(cells, [...head, char, ...tail]).chars.length === head.length + 1 + tail.length) {
      head.push(char);
    } else if (!own.includes(text[i]) && (isTyped || isDigit(char) || isLetter(char))) {
      // Marks that come along in a paste are nobody's mistake.
      refused ??= text[i];
    }
  }
  const all = seat(cells, [...head, ...tail]);
  return { plain: all.chars.join(""), caret: Math.min(head.length, all.chars.length), refused };
}

export type Mask = string | ((plain: string) => string);

export const maskFor = (mask: Mask, plain: string): Cell[] => readMask(typeof mask === "string" ? mask : mask(plain));

/** `fill`, with a mask that may depend on what's typed: it's asked about what would be there. */
export function fillWith(mask: Mask, plain: string, edit: Edit): Filled {
  if (typeof mask === "string") return fill(readMask(mask), plain, edit);
  const was = Array.from(plain);
  const text = Array.from(edit.text, plainOf).filter((char) => isDigit(char) || isLetter(char));
  const hoped = [...was.slice(0, edit.start), ...text, ...was.slice(edit.end)].join("");
  const filled = fill(maskFor(mask, hoped), plain, edit);
  const kept = held(maskFor(mask, filled.plain), filled.plain);
  return { ...filled, plain: kept, caret: Math.min(filled.caret, Array.from(kept).length) };
}
