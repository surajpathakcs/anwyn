// What the browser knows and the server doesn't: the present day and the page's language.
import { useMemo, useSyncExternalStore } from "react";
import { warnOnce } from "../internal/dev";
import { makeDay, type Day } from "./days";
import type { DateLabels } from "./types";
import { FALLBACK_LOCALE, isLocale, weekStartOf, wordsOf, type Words } from "./words";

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

const never = (): (() => void) => () => undefined;

/** Read where the visitor is. For handlers and client snapshots, never a server render. */
export function localToday(): Day {
  const now = new Date();
  return makeDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** "" on the server and while hydrating, so both write the same page. */
export const useToday = (): Day => useSyncExternalStore(never, localToday, () => "");

export interface Tongue {
  locale: string;
  words: Words;
  weekStart: number;
  labels: DateLabels;
}

export function useTongue(
  locale: string | undefined,
  weekStart: number | undefined,
  labels: Partial<DateLabels> | undefined,
): Tongue {
  const page = useSyncExternalStore(
    never,
    () => document.documentElement.lang || FALLBACK_LOCALE,
    () => FALLBACK_LOCALE,
  );
  const asked = locale ?? page;
  const known = isLocale(asked);
  if (!known) warnOnce(`date-locale-${asked}`, `"${asked}" is not a locale. Using ${FALLBACK_LOCALE}.`);
  const used = known ? asked : FALLBACK_LOCALE;
  const words = useMemo(() => wordsOf(used), [used]);
  const start = weekStart !== undefined && weekStart >= 0 && weekStart <= 6 ? Math.floor(weekStart) : null;
  return { locale: used, words, weekStart: start ?? weekStartOf(used), labels: { ...LABELS, ...labels } };
}
