// The words a picker uses: its own labels, and how the page's language writes days.
import { useDayWords, type DayWords } from "../internal/day-context";
import type { Refusal, Rules } from "./range";
import type { DateLabels } from "./types";

const nightsOf = (count: number): string => `${String(count)} ${count === 1 ? "night" : "nights"}`;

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
  askFrom: "Choose the first day",
  askTo: "Choose the last day",
  clear: "Clear",
  nights: (least, most) =>
    most === Infinity
      ? `${String(least)} nights or more`
      : least === most
        ? nightsOf(least)
        : least > 1
          ? `${String(least)} to ${String(most)} nights`
          : `Up to ${String(most)} nights`,
  invalid: "That doesn't read as a date",
  refused: "That date can't be chosen",
  tooEarly: (first) => `Choose ${first} or later`,
  tooLate: (last) => `Choose ${last} or earlier`,
  taken: "That day is unavailable",
  blocked: (day) => `${day} is unavailable, so end by then`,
  noRoom: (least) =>
    least > 1 ? `Fewer than ${String(least)} nights are free from that day` : "No night is free from that day",
  sameDay: "Choose a day after the first",
  tooShort: (nights, least) => `That's ${nightsOf(nights)}. The least is ${String(least)}`,
  tooLong: (nights, most) => `That's ${nightsOf(nights)}. The most is ${String(most)}`,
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

/** Why a day can't be chosen, in words. */
export function wordsFor(refusal: Refusal, { labels, words }: Tongue, rules: Rules): string {
  switch (refusal.why) {
    case "early":
      return labels.tooEarly(words.field(refusal.day));
    case "late":
      return labels.tooLate(words.field(refusal.day));
    case "blocked":
      return labels.blocked(words.field(refusal.day));
    case "taken":
      return labels.taken;
    case "same":
      return labels.sameDay;
    case "cramped":
      return labels.noRoom(refusal.nights);
    case "short":
      return labels.tooShort(refusal.nights, rules.minNights);
    case "long":
      return labels.tooLong(refusal.nights, rules.maxNights);
  }
}
