// How a locale writes times.
import { useMemo, useSyncExternalStore } from "react";
import { FALLBACK_LOCALE, isLocale } from "../internal/day-words";
import { warnOnce } from "../internal/dev";
import type { Marks } from "./time";

export interface Clock {
  hour12: boolean;
  /** A time as the field writes it. */
  write: (minutes: number) => string;
  /** The hour as it stands on a wheel. */
  hour: (hour: number) => string;
  /** What the two halves of the day are called. */
  periods: readonly [string, string];
  marks: Marks;
}

export function clockOf(locale: string, hour12: boolean | undefined): Clock {
  const style: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", timeZone: "UTC" };
  if (hour12 !== undefined) style.hourCycle = hour12 ? "h12" : "h23";
  const format = new Intl.DateTimeFormat(locale, style);
  const cycle = format.resolvedOptions().hourCycle;
  const twelve = cycle === "h12" || cycle === "h11";
  const parts = (minutes: number) => format.formatToParts(new Date(minutes * 60_000));
  const part = (minutes: number, type: Intl.DateTimeFormatPartTypes): string =>
    parts(minutes).find((p) => p.type === type)?.value ?? "";
  // A locale may call the halves more than two things over the day.
  const named = (from: number): string[] =>
    twelve ? [...new Set(Array.from({ length: 12 }, (_, h) => part((from + h) * 60, "dayPeriod")))] : [];
  const am = named(0);
  const pm = named(12);
  return {
    hour12: twelve,
    write: (minutes) => format.format(new Date(minutes * 60_000)),
    hour: (h) => part(h * 60, "hour"),
    periods: [part(9 * 60, "dayPeriod") || "am", part(15 * 60, "dayPeriod") || "pm"],
    marks: {
      am,
      pm,
      other: parts(9 * 60)
        .filter((p) => p.type === "literal" && /\p{L}{2}|\p{L}\./u.test(p.value))
        .map((p) => p.value.trim()),
    },
  };
}

const never = (): (() => void) => () => undefined;

/** As `locale` writes them, or else the page's own language. */
export function useClock(locale: string | undefined, hour12: boolean | undefined): Clock {
  const page = useSyncExternalStore(
    never,
    () => document.documentElement.lang || FALLBACK_LOCALE,
    () => FALLBACK_LOCALE,
  );
  const asked = locale ?? page;
  const known = isLocale(asked);
  if (!known) warnOnce(`time-locale-${asked}`, `"${asked}" is not a locale. Using ${FALLBACK_LOCALE}.`);
  const used = known ? asked : FALLBACK_LOCALE;
  return useMemo(() => clockOf(used, hour12), [used, hour12]);
}
