// What the browser knows and the server doesn't: the present day and the page's language.
import { useMemo, useSyncExternalStore } from "react";
import { FALLBACK_LOCALE, isLocale, weekStartOf, wordsOf, type Words } from "./day-words";
import { makeDay, type Day } from "./days";
import { warnOnce } from "./dev";

const never = (): (() => void) => () => undefined;

/** Read where the visitor is. For handlers and client snapshots, never a server render. */
export function localToday(): Day {
  const now = new Date();
  return makeDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** "" on the server and while hydrating, so both write the same page. */
export const useToday = (): Day => useSyncExternalStore(never, localToday, () => "");

export interface DayWords {
  locale: string;
  words: Words;
  /** The first day of the week: 0 is Sunday. */
  weekStart: number;
}

/** How days are written in `locale`, or else in the page's own language. */
export function useDayWords(locale: string | undefined, weekStart: number | undefined): DayWords {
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
  return { locale: used, words, weekStart: start ?? weekStartOf(used) };
}
