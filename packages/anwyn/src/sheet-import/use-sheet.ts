import { useEffect, useMemo, useRef, useState } from "react";
import { hasHeading, matchColumns } from "./match";
import { decode, readText } from "./text";
import type { SheetColumn, SheetImportLabels, SheetImportProps, SheetRefusals } from "./types";
import { checkRows } from "./values";
import { readXlsx } from "./xlsx";

/** One row of the file, with its cells in the order of your columns. */
export interface Line {
  /** Its place in the file, from 1, which is what a person sees beside it there. */
  at: number;
  cells: readonly string[];
  /** What the server said of it, by column, until that cell is changed. */
  refused?: Readonly<Record<string, string>>;
}

export type Step = "file" | "match" | "check" | "done";

interface Options extends Pick<SheetImportProps, "columns" | "onImport"> {
  maxRows: number;
  dayFirst: boolean;
  labels: SheetImportLabels;
  number: (value: number) => string;
}

const filled = (cells: readonly string[]): boolean => cells.some((cell) => cell.trim() !== "");

async function readFile(file: File): Promise<string[][]> {
  const bytes = await file.arrayBuffer();
  const [a, b] = new Uint8Array(bytes.slice(0, 2));
  // "PK" is a zip, which is what .xlsx is. D0 CF is the old .xls, which would come out as noise.
  if (a === 0x50 && b === 0x4b) return readXlsx(bytes);
  if (a === 0xd0 && b === 0xcf) throw new Error("An old workbook");
  return readText(decode(bytes));
}

const linesOf = (rows: readonly string[][], heading: boolean, matches: readonly (number | null)[]): Line[] =>
  rows
    .map((cells, i) => ({ at: i + 1, cells }))
    .slice(heading ? 1 : 0)
    .filter(({ cells }) => filled(cells))
    .map(({ at, cells }) => ({ at, cells: matches.map((from) => (from === null ? "" : (cells[from] ?? ""))) }));

/** Everything the import knows, from the file to the last row sent. */
export function useSheet({ columns, onImport, maxRows, dayFirst, labels, number }: Options) {
  const [step, setStep] = useState<Step>("file");
  const [rows, setRows] = useState<string[][]>([]);
  const [heading, setHeading] = useState(true);
  const [matches, setMatches] = useState<(number | null)[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** How far along the import is, or null when none is running. */
  const [sending, setSending] = useState<number | null>(null);
  const [imported, setImported] = useState(0);
  const stop = useRef<AbortController | null>(null);
  /** The last file wins, however long an earlier one takes to read. */
  const turn = useRef(0);
  useEffect(() => () => stop.current?.abort(), []);

  const checked = useMemo(() => {
    const found = checkRows(
      lines.map(({ cells }) => cells),
      { columns, dayFirst, labels, place: (i) => number(lines[i].at) },
    );
    return found.map(({ row, wrong }, i) => ({ row, wrong: { ...lines[i].refused, ...wrong } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the words may be new each time, and only matter when the rows are read again
  }, [lines, columns, dayFirst]);

  const take = (all: string[][]): void => {
    const last = all.findLastIndex(filled);
    const kept = all.slice(0, last + 1);
    // Titles or empty lines above the table are left out.
    const width = Math.max(0, ...kept.slice(0, 50).map((cells) => cells.filter((cell) => cell.trim()).length));
    const first = kept.findIndex((cells) => cells.filter((cell) => cell.trim()).length > width / 2);
    const count = kept.filter(filled).length;
    const refuse =
      first < 0 ? labels.nothing : count > maxRows + 1 ? labels.tooMany(number(count), number(maxRows)) : null;
    if (refuse) {
      setProblem(refuse);
      return;
    }
    const start = kept.map((cells, i) => (i < first ? [] : cells));
    const table = start.slice(first);
    const isHeading = hasHeading(table, columns);
    if (isHeading && !table.slice(1).some(filled)) {
      setProblem(labels.nothing);
      return;
    }
    setRows(start);
    setHeading(isHeading);
    setMatches(isHeading ? matchColumns(table[0], columns) : columns.map((_, i) => (i < width ? i : null)));
    setProblem(null);
    setImported(0);
    setStep("match");
  };

  const first = rows.findIndex(filled);
  const table = first < 0 ? [] : rows.slice(first);

  return {
    step,
    reading,
    problem,
    sending,
    imported,
    heading,
    matches,
    lines,
    checked,
    /** What each column of the file is called, and a few of its values. */
    theirs: Array.from({ length: Math.max(0, ...table.slice(0, 50).map((cells) => cells.length)) }, (_, i) => ({
      name: (heading && table[0]?.[i]?.trim()) || String.fromCharCode(65 + (i % 26)).repeat(Math.floor(i / 26) + 1),
      some: table
        .slice(heading ? 1 : 0, 50)
        .map((cells) => (cells[i] ?? "").trim())
        .filter(Boolean)
        .slice(0, 3),
    })),
    async read(file: File) {
      const mine = ++turn.current;
      setReading(true);
      setProblem(null);
      try {
        const all = await readFile(file);
        if (mine === turn.current) take(all);
      } catch {
        if (mine === turn.current) setProblem(labels.unreadable);
      } finally {
        if (mine === turn.current) setReading(false);
      }
    },
    paste: (text: string) => take(readText(text)),
    setHeading,
    match: (mine: number, from: number | null) =>
      // One column of the file fills one of yours: taking it from another leaves that one empty.
      setMatches((old) => old.map((at, i) => (i === mine ? from : at === from ? null : at))),
    toCheck: () => {
      const start = first < 0 ? 0 : first;
      const made = linesOf(rows.slice(start), heading, matches);
      setLines(made.map((line) => ({ ...line, at: line.at + start })));
      setStep("check");
    },
    toMatch: () => {
      setProblem(null);
      setStep("match");
    },
    restart: () => {
      turn.current++;
      stop.current?.abort();
      setSending(null);
      setProblem(null);
      setRows([]);
      setLines([]);
      setStep("file");
    },
    edit: (at: number, column: number, text: string) =>
      setLines((old) =>
        old.map((line) => {
          if (line.at !== at || line.cells[column] === text) return line;
          const refused = Object.fromEntries(
            Object.entries(line.refused ?? {}).filter(([id]) => id !== columns[column].id),
          );
          return { at, cells: line.cells.map((cell, i) => (i === column ? text : cell)), refused };
        }),
      ),
    leaveOut: (at: number) => setLines((old) => old.filter((line) => line.at !== at)),
    async send() {
      const right = lines.filter((_, i) => Object.keys(checked[i].wrong).length === 0);
      const given = checked.filter(({ wrong }) => Object.keys(wrong).length === 0).map(({ row }) => row);
      if (!given.length || sending !== null) return;
      const mine = new AbortController();
      stop.current = mine;
      setProblem(null);
      setSending(0);
      let refusals: SheetRefusals = {};
      try {
        refusals =
          (await onImport(given, {
            signal: mine.signal,
            progress: (part) => {
              if (!mine.signal.aborted) setSending(Math.min(1, Math.max(0, part)));
            },
          })) ?? {};
      } catch {
        if (mine.signal.aborted) return;
        setSending(null);
        setProblem(labels.failed);
        return;
      }
      if (mine.signal.aborted) return;
      // What went in leaves the list. What was wrong before, or was refused now, stays to be corrected.
      const said = new Map(right.map((line, i) => [line.at, refusals[i] as Record<string, string> | undefined]));
      const left = lines.flatMap((line): Line[] => {
        if (!said.has(line.at)) return [line];
        const refused = said.get(line.at);
        return refused && Object.keys(refused).length ? [{ ...line, refused }] : [];
      });
      setImported((n) => n + lines.length - left.length);
      setLines(left);
      setSending(null);
      if (!left.length) setStep("done");
    },
  };
}

export type Sheet = ReturnType<typeof useSheet>;
export type { SheetColumn };
