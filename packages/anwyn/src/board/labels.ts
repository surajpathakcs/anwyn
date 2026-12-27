import type { BoardLabels } from "./types";

type Where = (name: string, column: string, place: number, count: number) => string;
const where: Where = (name, column, place, count) => `${name}, ${column}, ${place} of ${count}`;

export const WORDS: Required<BoardLabels> = {
  card: "card",
  help: "Space lifts the card, the arrows move it, space or enter puts it down, escape puts it back.",
  openHelp: "Enter opens the card.",
  lifted: (...at) => `Lifted: ${where(...at)}`,
  moved: where,
  dropped: (...at) => `Put down: ${where(...at)}`,
  returned: (...at) => `Put back: ${where(...at)}`,
  refused: (...at) => `It can't go there: ${where(...at)}`,
  add: "Add",
  addTo: (column) => `Add to ${column}`,
  count: (count, limit) => (limit === undefined ? String(count) : `${count}/${limit}`),
  countName: (count, limit) =>
    `${count} ${count === 1 ? "card" : "cards"}${limit === undefined ? "" : `, limit ${limit}`}`,
  empty: "Nothing here",
  write: "What needs doing?",
  added: (text, column) => `Added to ${column}: ${text}`,
};
