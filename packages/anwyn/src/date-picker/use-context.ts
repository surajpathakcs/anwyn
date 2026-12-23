// The words a picker uses: its own labels, and how the page's language writes days.
import { useDayWords, type DayWords } from "../internal/day-context";
import type { DateLabels } from "./types";

const LABELS: DateLabels = {
  open: "Choose date",
  close: "Close",
  previous: "Previous month",
  next: "Next month",
  months: "choose month and year",
  earlier: "Earlier years",
  later: "Later years",
  unavailable: "unavailable",
  from: "From",
  to: "To",
  invalid: "That doesn't read as a date",
  refused: "That date can't be chosen",
  missing: "Please choose a date",
};

export interface Tongue extends DayWords {
  labels: DateLabels;
}

export function useTongue(
  locale: string | undefined,
  weekStart: number | undefined,
  labels: Partial<DateLabels> | undefined,
): Tongue {
  return { ...useDayWords(locale, weekStart), labels: { ...LABELS, ...labels } };
}
