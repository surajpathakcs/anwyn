import type { SheetImportLabels } from "./types";

const rows = (count: number, written: string): string => `${written} ${count === 1 ? "row" : "rows"}`;

const words: SheetImportLabels = {
  choose: "Choose a file",
  drop: "or drop one here, or paste copied cells",
  takes: "Excel or CSV",
  reading: "Reading the file",
  unreadable: "That file can't be read. Save it as .xlsx or .csv and try again.",
  nothing: "There are no rows in that file.",
  tooMany: (count, most) => `That's ${count} rows. The most is ${most}.`,
  match: "Match the columns",
  inFile: "In your file",
  leave: "Not in the file",
  needed: "needed",
  unused: (names) => `Not used: ${names}`,
  heading: "The first row is a heading",
  other: "Another file",
  check: "Check the rows",
  back: "Back to the columns",
  ready: (count, written) => (count === 1 ? "The row is ready" : `All ${written} rows are ready`),
  look: (wrong, all) => `${wrong} of ${all} rows need a look`,
  only: "Only those",
  row: "Row",
  page: "Pages",
  previous: "Previous page",
  next: "Next page",
  pageOf: (page, pages) => `${page} of ${pages}`,
  leaveOut: (row) => `Leave out row ${row}`,
  import: (count, written) => `Import ${rows(count, written)}`,
  importRight: (count, written) =>
    count === 1 ? "Import the one that is right" : `Import the ${written} that are right`,
  importing: "Importing",
  done: (count, written) => `${rows(count, written)} imported`,
  failed: "It didn't go through. Nothing you corrected is lost.",
  empty: "This is needed",
  number: "This isn't a number",
  date: "This isn't a day",
  email: "This isn't an email address",
  choice: (options) => `One of: ${options}`,
  yesNo: "Yes or no",
  twice: (row) => `Also in row ${row}`,
};

export const labelsOf = (own?: Partial<SheetImportLabels>): SheetImportLabels => ({ ...words, ...own });
