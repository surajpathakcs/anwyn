import type { Choice } from "./values";

/** Where the table's rows come from, whether they're all here or fetched. */
export interface Source<Row> {
  /** How many match. Undefined until that's known. */
  total: number | undefined;
  /** The row at a place among those that match, if it's here. */
  at: (place: number) => Row | undefined;
  /** What's shown is on its way out, or something is still to come. */
  isBusy: boolean;
  hasFailed: boolean;
  retry: () => void;
  /** The keys of all rows that match. Null if not all of them are here. */
  keys: (() => readonly string[]) | null;
  choices: (column: string) => Choice[];
}
