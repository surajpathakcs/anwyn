// What a cell's text means, and what's wrong with it. Pure.
import { bare } from "./match";
import type { SheetColumn, SheetImportLabels, SheetRow, SheetValue } from "./types";

type Read = { value: SheetValue } | { wrong: string };

/** "1,234.5", "1.234,5", "£1 234" and "(12)" are all numbers. "12 Main St" isn't. */
export function readNumber(text: string): number | null {
  let it = text.trim().replace(/[\s\u00a0\u202f']/g, "");
  const below = /^\(.*\)$/.test(it) || /^-|-$/.test(it);
  it = it.replace(/^[(+-]+|[)-]+$/g, "").replace(/^(?:[$€£¥₹]|[A-Z]{3}(?=\d))|(?:[$€£¥₹%]|(?<=\d)[A-Z]{3})$/g, "");
  if (!/^\d[\d.,]*$|^[.,]\d+$/.test(it)) return null;
  const [dot, comma] = [it.lastIndexOf("."), it.lastIndexOf(",")];
  if (dot >= 0 && comma >= 0) it = dot > comma ? it.replaceAll(",", "") : it.replaceAll(".", "").replace(",", ".");
  // A comma alone: in threes it groups, otherwise it's where the fraction starts.
  else if (comma >= 0) it = /^\d{1,3}(,\d{3})+$/.test(it) ? it.replaceAll(",", "") : it.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3}){2,}$/.test(it)) it = it.replaceAll(".", "");
  const value = Number(it);
  return Number.isFinite(value) ? (below ? -value : value) : null;
}

const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

/** A day as "2026-12-26", or null. `dayFirst` is for 03/04/2026. */
export function readDate(text: string, dayFirst: boolean): string | null {
  // What comes after a day is a time.
  const it = text.trim().replace(/[T\s]+\d{1,2}:\d{2}.*$/, "");
  let parts: [year: number, month: number, day: number] | null = null;
  const year4 = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(it);
  const short = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/.exec(it);
  const named = /^(?:\p{L}+,?\s+)?(\d{1,2})(?:st|nd|rd|th)?[\s-]+(\p{L}{3,})\.?,?[\s-]+(\d{4})$/u.exec(it);
  const american = /^(?:\p{L}+,\s+)?(\p{L}{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/u.exec(it);
  const monthOf = (word: string): number => months.indexOf(word.slice(0, 3).toLowerCase()) + 1;
  if (year4) parts = [Number(year4[1]), Number(year4[2]), Number(year4[3])];
  else if (short) {
    const [a, b] = [Number(short[1]), Number(short[2])];
    const year = Number(short[3]) + (short[3].length === 2 ? (Number(short[3]) < 50 ? 2000 : 1900) : 0);
    // Where only one way can be a day, it's that way.
    const first = a > 12 ? true : b > 12 ? false : dayFirst;
    parts = first ? [year, b, a] : [year, a, b];
  } else if (named) parts = [Number(named[3]), monthOf(named[2]), Number(named[1])];
  else if (american) parts = [Number(american[3]), monthOf(american[1]), Number(american[2])];
  if (!parts) return null;
  const [year, month, day] = parts;
  const made = new Date(Date.UTC(year, month - 1, day));
  if (month < 1 || made.getUTCMonth() !== month - 1 || made.getUTCDate() !== day) return null;
  return made.toISOString().slice(0, 10);
}

const yes = new Set(["yes", "y", "true", "1", "x", "on", "✓", "✔"]);
const no = new Set(["no", "n", "false", "0", "off"]);

export function readCell(text: string, column: SheetColumn, dayFirst: boolean, labels: SheetImportLabels): Read {
  const it = text.trim();
  if (it === "") return column.required ? { wrong: labels.empty } : { value: null };
  switch (column.kind) {
    case "number": {
      const value = readNumber(it);
      return value === null ? { wrong: labels.number } : { value };
    }
    case "date": {
      const value = readDate(it, dayFirst);
      return value === null ? { wrong: labels.date } : { value };
    }
    case "email":
      return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@.,;<>]{2,}$/.test(it) ? { value: it } : { wrong: labels.email };
    case "choice": {
      const value = column.options?.find((option) => bare(option) === bare(it));
      return value === undefined ? { wrong: labels.choice((column.options ?? []).join(", ")) } : { value };
    }
    case "yes-no": {
      const word = it.toLowerCase();
      return yes.has(word) ? { value: true } : no.has(word) ? { value: false } : { wrong: labels.yesNo };
    }
    default:
      return { value: it };
  }
}

export interface Checked {
  row: SheetRow;
  /** What's wrong, by the column's id. */
  wrong: Record<string, string>;
}

interface CheckOptions {
  columns: readonly SheetColumn[];
  dayFirst: boolean;
  labels: SheetImportLabels;
  /** How a row's place is written, from 1. */
  place: (index: number) => string;
}

/** `lines` are the cells in the order of the columns. */
export function checkRows(
  lines: readonly (readonly string[])[],
  { columns, dayFirst, labels, place }: CheckOptions,
): Checked[] {
  const seen = columns.map(() => new Map<string, number>());
  return lines.map((cells, index) => {
    const row: SheetRow = {};
    const wrong: Record<string, string> = {};
    columns.forEach((column, i) => {
      const read = readCell(cells[i] ?? "", column, dayFirst, labels);
      if ("wrong" in read) {
        wrong[column.id] = read.wrong;
        row[column.id] = null;
        return;
      }
      row[column.id] = read.value;
      if (column.unique && read.value !== null) {
        const key = String(read.value).toLowerCase();
        const before = seen[i].get(key);
        if (before === undefined) seen[i].set(key, index);
        else wrong[column.id] = labels.twice(place(before));
      }
    });
    for (const column of columns) {
      const value = row[column.id];
      const said = value === null || wrong[column.id] ? undefined : column.check?.(value, row);
      if (said) wrong[column.id] = said;
    }
    return { row, wrong };
  });
}
