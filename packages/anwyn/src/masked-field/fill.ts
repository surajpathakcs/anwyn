// What an edit does to what's in the mask: a character typed, a part put in, or a whole value at once. Pure.
//
// The rule for more than one character is all or nothing. A value that doesn't fit is refused as it is, since what
// would be left of it may well be another that looks right: 12/2027 would become 12/20.
import type { Edit } from "../internal/typed-text";
import { fits, held, isDigit, isLetter, maskFor, plainOf, readMask, seat, type Cell, type Mask } from "./mask";

export interface Filled {
  plain: string;
  /** How many of its characters the caret stands after. */
  caret: number;
  /** What couldn't be taken, if anything: a character, or a whole value. */
  refused: string | null;
  /** How far the beginning that the mask writes itself, such as +44, has been typed by hand all the same. */
  gone: number;
}

interface Rules {
  /** Whether a separator typed early puts zeros before the digits of its group. */
  pad?: boolean;
  /** `gone` as the last edit left it. */
  gone?: number;
}

const isMark = (char: string): boolean => !isDigit(char) && !isLetter(char);
const isSame = (a: string, b: string): boolean => plainOf(a) === plainOf(b);

/** Takes an edit in. What was there before stays, so a full mask takes no more. */
export function fill(cells: readonly Cell[], plain: string, edit: Edit, { pad = false, gone = 0 }: Rules = {}): Filled {
  const was = Array.from(plain);
  const head = was.slice(0, edit.start);
  const tail = was.slice(edit.end);
  // Character by character, or "½" would become three.
  const text = Array.from(edit.text.normalize("NFC"));
  const done = (put: readonly string[], refused: string | null = null, gone = 0): Filled => {
    const all = seat(cells, [...head, ...put, ...tail]).chars;
    return { plain: all.join(""), caret: Math.min(head.length + put.length, all.length), refused, gone };
  };

  if (text.length === 1) {
    const char = plainOf(text[0]);
    if (fitsIn(cells, head, [char], tail)) return typedBegin(cells, plain, char, gone) ?? done([char]);
    const closed = pad && tail.length === 0 ? close(cells, head, text[0]) : null;
    if (closed) return { plain: closed.join(""), caret: closed.length, refused: null, gone: 0 };
    return typedBegin(cells, plain, text[0], gone) ?? done([], isNext(cells, head, text[0]) ? null : text[0]);
  }
  if (text.length === 0) return done([]);

  const put = head.length + tail.length === 0 ? whole(cells, text, pad) : part(cells, head, text, tail);
  // As it was, with the selection still in it.
  return put ? done(put) : { plain, caret: edit.end, refused: edit.text.trim() || null, gone: 0 };
}

const slotsOf = (cells: readonly Cell[]): Cell[] => cells.filter((cell) => cell.kind !== null);

/** Whether `put` can follow `head` with no seat left open, and everything after it still finds one. */
function fitsIn(
  cells: readonly Cell[],
  head: readonly string[],
  put: readonly string[],
  tail: readonly string[],
): boolean {
  const { seats } = seat(cells, [...head, ...put, ...tail]);
  if (seats.length !== head.length + put.length + tail.length) return false;
  return put.every((_, index) => {
    const at = head.length + index;
    const from = at === 0 ? 0 : seats[at - 1] + 1;
    return cells.slice(from, seats[at]).every((cell) => cell.kind === null);
  });
}

/** Whether it's one of the marks the mask writes at this very place. */
function isNext(cells: readonly Cell[], head: readonly string[], char: string): boolean {
  const from = (seat(cells, head).seats.at(-1) ?? -1) + 1;
  const next = cells.findIndex((cell, index) => index >= from && cell.kind !== null);
  return cells.slice(from, next < 0 ? cells.length : next).some((cell) => cell.char === char);
}

/** The beginning of a mask such as "+44 9999", typed by hand: its plus says that the 44 isn't the number yet. */
function typedBegin(cells: readonly Cell[], plain: string, char: string, gone: number): Filled | null {
  const begin = cells.slice(
    0,
    cells.findIndex((cell) => cell.kind !== null),
  );
  const isOne = plain === "" && begin.length > 0 && isMark(begin[0].char) && begin.some((cell) => !isMark(cell.char));
  if (!isOne || gone >= begin.length || !isSame(begin[gone].char, char)) return null;
  return { plain, caret: 0, refused: null, gone: gone + 1 };
}

/** "1/" as "01/": the zeros its last group still wants, put before its digits. Null if `mark` doesn't close it. */
function close(cells: readonly Cell[], head: readonly string[], mark: string): string[] | null {
  const last = seat(cells, head).seats.at(-1);
  if (last === undefined) return null;
  const start = cells.findLastIndex((cell, index) => index < last && cell.kind === null) + 1;
  const end = cells.findIndex((cell, index) => index > last && cell.kind === null);
  if (end < 0 || cells[end].char !== mark || cells.slice(start, end).some((cell) => cell.kind !== "digit")) return null;
  const typed = last - start + 1;
  const before = head.length - typed;
  return [
    ...head.slice(0, before),
    ...Array.from(
      head
        .slice(before)
        .join("")
        .padStart(end - start, "0"),
    ),
  ];
}

/** A part of a value, into what is there. Its marks count for nothing. */
function part(
  cells: readonly Cell[],
  head: readonly string[],
  text: readonly string[],
  tail: readonly string[],
): string[] | null {
  const put = text.map(plainOf).filter((char) => !isMark(char));
  return put.length > 0 && fitsIn(cells, head, put, tail) ? put : null;
}

/** A value that takes the place of everything, or its beginning. */
function whole(cells: readonly Cell[], text: readonly string[], pad: boolean): string[] | null {
  const chars = text.map(plainOf);
  const isOurs = (char: string): boolean => cells.some((cell) => fits(cell.kind, char) || cell.char === char);
  // Words around it are left out, if they can't be part of it: "Sort code 12-34-56".
  const bare = chars.map((char) => (isOurs(char) ? char : " "));
  return read(cells, chars, pad) ?? read(cells, bare, pad);
}

function read(cells: readonly Cell[], chars: readonly string[], pad: boolean): string[] | null {
  const value = chars.filter((char) => !isMark(char));
  if (value.length === 0) return null;
  const fixed = withFixed(cells, value);
  const slots = slotsOf(cells);
  if (fixed?.length === slots.length) return fixed;
  // It begins as the mask does, with a plus, so the digits after it are the mask's own or it's something else.
  const mark = chars.find((char) => char.trim() !== "");
  const own = cells.findIndex((cell) => !isMark(cell.char) || cell.kind !== null);
  if (own > 0 && cells[own].kind === null && cells[0].char === mark) return fixed;

  if (!fitsIn(cells, [], value, [])) return grouped(cells, chars, pad);
  const pieces = piecesOf(chars);
  const groups = groupsOf(cells);
  const isAlike = pieces.length === 1 || pieces.every((piece, index) => piece.length === groups.at(index)?.length);
  if (isAlike || (value.length === slots.length && pieces.length !== groups.length)) return value;
  return grouped(cells, chars, pad);
}

/** The value without the letters and digits the mask writes itself, if it has every one of them so far. */
function withFixed(cells: readonly Cell[], value: readonly string[]): string[] | null {
  const own = cells.filter((cell) => cell.kind !== null || !isMark(plainOf(cell.char)));
  if (value.length > own.length || own.every((cell) => cell.kind !== null)) return null;
  const isRight = value.every((char, index) => {
    const { kind, char: fixed } = own[index];
    return kind === null ? fixed === char : fits(kind, char);
  });
  return isRight ? value.filter((_, index) => own[index].kind !== null) : null;
}

const piecesOf = (chars: readonly string[]): string[] =>
  chars
    .map((char) => (isMark(char) ? " " : char))
    .join("")
    .split(" ")
    .filter(Boolean);

/** The seats that lie side by side, together. */
function groupsOf(cells: readonly Cell[]): Cell[][] {
  const groups: Cell[][] = [];
  cells.forEach((cell, index) => {
    if (cell.kind === null) return;
    if (index > 0 && cells[index - 1].kind !== null) groups[groups.length - 1].push(cell);
    else groups.push([cell]);
  });
  return groups;
}

/** Piece by piece, where its own marks part it. A short one is only right if it's the last, or may be padded. */
function grouped(cells: readonly Cell[], chars: readonly string[], pad: boolean): string[] | null {
  const pieces = piecesOf(chars);
  const groups = groupsOf(cells);
  if (pieces.length < 2 || pieces.length > groups.length) return null;
  const put = pieces.map((piece, index) => {
    const group = groups[index];
    const isLast = index === pieces.length - 1;
    const isShort = piece.length < group.length;
    if (isShort && !isLast && !(pad && group.every((cell) => cell.kind === "digit"))) return null;
    return piece.length > group.length ? null : isLast ? piece : piece.padStart(group.length, "0");
  });
  if (put.includes(null)) return null;
  const value = Array.from(put.join(""));
  return fitsIn(cells, [], value, []) ? value : null;
}

/** `fill`, with a mask that may depend on what's typed: it's asked about what would be there. */
export function fillWith(mask: Mask, plain: string, edit: Edit, rules?: Rules): Filled {
  if (typeof mask === "string") return fill(readMask(mask), plain, edit, rules);
  const was = Array.from(plain);
  const text = Array.from(edit.text, plainOf).filter((char) => !isMark(char));
  const hoped = [...was.slice(0, edit.start), ...text, ...was.slice(edit.end)].join("");
  const filled = fill(maskFor(mask, hoped), plain, edit, rules);
  const kept = held(maskFor(mask, filled.plain), filled.plain);
  return { ...filled, plain: kept, caret: Math.min(filled.caret, Array.from(kept).length) };
}
