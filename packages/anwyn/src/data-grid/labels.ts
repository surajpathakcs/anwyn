import type { DataGridLabels } from "./types";

const of = (count: number, one: string): string => `${count.toLocaleString("en")} ${one}${count === 1 ? "" : "s"}`;
const quoted = (text: string): string => `\u201c${text.length > 40 ? `${text.slice(0, 39)}\u2026` : text}\u201d`;

export const LABELS: DataGridLabels = {
  empty: "Nothing here yet",
  notNumber: (text) => `${quoted(text)} isn't a number`,
  notDate: (text) => `${quoted(text)} isn't a date`,
  notChoice: (text) => `${quoted(text)} isn't one of the choices`,
  notCheck: (text) => `${quoted(text)} isn't yes or no`,
  locked: "This can't be changed",
  notSaved: (reason) => (reason ? `Not saved. ${reason}` : "Not saved"),
  again: "Try again",
  refused: (count) => `${of(count, "cell")} refused`,
  show: "Show",
  dismiss: "Dismiss",
  selected: (rows, columns) => `${of(rows, "row")}, ${of(columns, "column")}`,
  copied: (count) => `${of(count, "cell")} copied`,
  pasted: (count) => `${of(count, "cell")} pasted`,
  filled: (count) => `${of(count, "cell")} filled`,
  cleared: (count) => `${of(count, "cell")} cleared`,
  passed: (count) => `${count.toLocaleString("en")} can't be changed`,
  lost: (rows, columns) =>
    `${[rows > 0 ? of(rows, "row") : "", columns > 0 ? of(columns, "column") : ""].filter(Boolean).join(" and ")} didn't fit`,
  undone: "Undone",
  redone: "Redone",
  unreachable: "Nothing done: a cell this changed isn't here now, or is locked",
  newer: (count) =>
    `${of(count, "cell")} ${count === 1 ? "has changed since, and was" : "have changed since, and were"} left`,
  gone: (text) => (text ? `That row was taken away. You had typed ${quoted(text)}` : "That row was taken away"),
  width: (column, pixels) => `${column}, ${pixels} wide`,
  clipboard: "The browser didn't allow it",
  saving: "Saving",
  tools: "Selected cells",
  edit: "Edit",
  copy: "Copy",
  paste: "Paste",
  clear: "Clear",
  undo: "Undo",
  redo: "Redo",
  help: "Type to replace a cell, F2 to edit it. Shift with the arrows selects. Control C, V and Z copy, paste and undo. Escape, then Tab, leaves the grid.",
};
