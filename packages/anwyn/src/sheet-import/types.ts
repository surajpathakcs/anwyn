import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** What a cell becomes. An empty one that isn't required is null. */
export type SheetValue = string | number | boolean | null;
export type SheetRow = Record<string, SheetValue>;

export interface SheetColumn {
  /** The name it has in the rows you get. */
  id: string;
  /** What people see. A heading in the file that says the same is matched to it. */
  name: string;
  /** Other headings that mean this one, such as "E-mail address". */
  also?: readonly string[];
  /** What it holds. A date becomes "2026-12-26", yes and no become true and false. Default "text". */
  kind?: "text" | "number" | "date" | "email" | "choice" | "yes-no";
  /** For a "choice": what it may be. Case doesn't matter in the file. */
  options?: readonly string[];
  /** It can't be empty. Default false. */
  required?: boolean;
  /** No two rows may have the same. Default false. */
  unique?: boolean;
  /** Your own rule. Returns what's wrong, or nothing. Only asked about a cell that is otherwise right. */
  check?: (value: NonNullable<SheetValue>, row: SheetRow) => string | undefined;
}

export interface SheetTools {
  /** Aborted when the piece goes away. */
  signal: AbortSignal;
  /** Say how far along it is, from 0 to 1. */
  progress: (fraction: number) => void;
}

/** What your server refused: what's wrong, by the row's place in what you were given, and the column's id. */
export type SheetRefusals = Readonly<Record<number, Readonly<Record<string, string>>>>;

/** Every word it shows or says, for translating. */
export interface SheetImportLabels {
  /** Default "Choose a file". */
  choose: string;
  /** Default "or drop one here, or paste copied cells". */
  drop: string;
  /** Default "Excel or CSV". */
  takes: string;
  /** Default "Reading the file". */
  reading: string;
  /** Default "That file can't be read. Save it as .xlsx or .csv and try again." */
  unreadable: string;
  /** Default "There are no rows in that file." */
  nothing: string;
  /** Default "That's 12,000 rows. The most is 10,000." */
  tooMany: (rows: string, most: string) => string;
  /** Default "Match the columns". */
  match: string;
  /** Default "In your file". */
  inFile: string;
  /** For a column that isn't in the file. Default "Not in the file". */
  leave: string;
  /** Default "needed". */
  needed: string;
  /** Default "Not used: Notes, Fax". */
  unused: (names: string) => string;
  /** Default "The first row is a heading". */
  heading: string;
  /** Default "Another file". */
  other: string;
  /** Default "Check the rows". */
  check: string;
  /** Default "Back to the columns". */
  back: string;
  /** Default "All 240 rows are ready". */
  ready: (rows: number, written: string) => string;
  /** Default "12 of 240 rows need a look". */
  look: (wrong: string, rows: string) => string;
  /** Default "Only those". */
  only: string;
  /** Default "Row". */
  row: string;
  /** Default "Leave out row 12". */
  leaveOut: (row: string) => string;
  /** Default "Pages", "Previous page" and "Next page". */
  page: string;
  previous: string;
  next: string;
  /** Default "2 of 10". */
  pageOf: (page: string, pages: string) => string;
  /** Default "Import 240 rows". */
  import: (rows: number, written: string) => string;
  /** Default "Import the 228 that are right". */
  importRight: (rows: number, written: string) => string;
  /** Default "Importing". */
  importing: string;
  /** Default "240 rows imported". */
  done: (rows: number, written: string) => string;
  /** Default "It didn't go through. Nothing you corrected is lost." */
  failed: string;
  /** Default "This is needed", and the like. */
  empty: string;
  number: string;
  date: string;
  email: string;
  choice: (options: string) => string;
  yesNo: string;
  /** Default "Also in row 4". */
  twice: (row: string) => string;
}

export interface SheetImportProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What you want to know about each row. */
  columns: readonly SheetColumn[];
  /** What is imported, for screen readers, such as "Import guests". */
  label: string;
  /**
   * Gets the rows, clean and in order. Resolve when they're in, or with what was refused, to have it corrected. Reject,
   * and another try is offered.
   */
  // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- returning nothing means they are all in
  onImport: (rows: SheetRow[], tools: SheetTools) => Promise<SheetRefusals | void>;
  /** The most rows it takes. Default 10,000. */
  maxRows?: number;
  /** How a day like 03/04/2026 is meant. Default "day-first". */
  dates?: "day-first" | "month-first";
  /** How numbers are written on the screen. Default "en-US". */
  locale?: string;
  /** Any of the words it shows or says. */
  labels?: Partial<SheetImportLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
