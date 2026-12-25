// The board of effect="flip": how long it is, what stands on each flap, and how it fits the line it's in.
import { graphemes, isJoined } from "./letters";
import { make } from "./scene";

export interface Board {
  columns: number;
  rows: number;
  /** In a joined script a flap carries a whole word, and all are as wide as the longest. */
  longest?: string;
}

/** What goes on the flaps, row after row. A word that has no room left in a row begins the next. */
export function rowsOf(text: string, columns = Infinity): string[][] {
  const joined = isJoined(text);
  const rows: string[][] = [[]];
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    const flaps = joined ? [word] : graphemes(word);
    const row = rows[rows.length - 1];
    if (row.length) flaps.unshift(...(joined ? [] : [" "]));
    if (row.length && row.length + flaps.length > columns) rows.push(flaps.filter((flap) => flap !== " "));
    else row.push(...flaps);
  }
  return rows;
}

/** A board is as long as the longest of its words, and shows blanks after the short ones. */
export function boardOf(words: readonly string[], columns = Infinity): Board {
  const all = words.map((word) => rowsOf(word, columns));
  const joined = words.filter(isJoined).flatMap((word) => rowsOf(word).flat());
  return {
    columns: Math.max(0, ...all.flat().map((row) => row.length)),
    rows: Math.max(1, ...all.map((rows) => rows.length)),
    longest: joined.reduce<string | undefined>((a, b) => (a && a.length >= b.length ? a : b), undefined),
  };
}

/** Every flap of the board with this word on it, blanks and all. */
export function flapsOn({ columns, rows }: Board, text: string): string[] {
  const lines = rowsOf(text, columns);
  return Array.from({ length: rows * columns }, (_, i) => lines[Math.floor(i / columns)]?.[i % columns] ?? " ");
}

export function cellIn(parent: Element, { longest }: Board): HTMLElement {
  const cell = make(parent, "anwyn-words-cell");
  if (longest) cell.dataset.anwynLongest = longest;
  return cell;
}

/** For a board that is too long for its line: flaps in a row, how big they are, and how wide each is, in em. */
export interface Fit {
  columns: number;
  size: number;
  cell: number;
}
/** The space between two flaps, and what the case has round them. As in the stylesheet. */
const GAP = 0.036;
const CASE = 0.18;

export function fitOf(root: HTMLElement, box: HTMLElement, words: readonly string[]): Fit | null {
  const whole = boardOf(words);
  const line = make(root, "anwyn-words-line");
  const probe = make(box, "anwyn-words-probe");
  const em = (el: Element): number => parseFloat(getComputedStyle(el).fontSize) || 16;
  const wide = (el: Element): number => el.getBoundingClientRect().width / em(box);
  let long = 0;
  let cell = 0;
  for (const word of words) {
    probe.replaceChildren();
    for (const flap of flapsOn(whole, word)) cellIn(probe, whole).append(flap.trim() ? flap : "\u00a0");
    long = Math.max(long, wide(probe));
    cell = Math.max(cell, ...Array.from(probe.children, wide));
  }
  const room = line.getBoundingClientRect().width / em(root) - CASE;
  line.remove();
  probe.remove();
  if (room <= 0 || long <= room + 0.01) return null;
  const columns = Math.max(1, Math.floor(room / (cell + GAP)));
  // One word longer than the line: smaller letters, rather than a word in two.
  const size = Math.min(1, room / (boardOf(words, columns).columns * (cell + GAP)));
  return { columns, size: Math.floor(size * 1000) / 1000, cell: Math.ceil(cell * 1000) / 1000 };
}
