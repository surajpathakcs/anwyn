import { warnOnce } from "../internal/dev";
import { compass } from "./dial";
import type { SundialMoment } from "./types";
import type { Zone } from "./zone";

export const MINUTE = 60000;

export interface Formats {
  time: Intl.DateTimeFormat;
  hour: Intl.DateTimeFormat;
}

export function makeFormats(locale: string | undefined, hour12: boolean | undefined): Formats {
  const hourCycle = hour12 === undefined ? undefined : hour12 ? "h12" : "h23";
  const build = (loc: string | undefined): Formats => ({
    time: new Intl.DateTimeFormat(loc, { hour: "numeric", minute: "2-digit", hourCycle, timeZone: "UTC" }),
    hour: new Intl.DateTimeFormat(loc, { hour: "numeric", hourCycle, timeZone: "UTC" }),
  });
  try {
    return build(locale);
  } catch {
    warnOnce("sundial-locale", `Sundial: unknown locale "${String(locale)}"; using the default locale.`);
    return build(undefined);
  }
}

export const clock = (f: Intl.DateTimeFormat, zone: Zone, ms: number): string =>
  f.format(ms + zone.offset(ms) * MINUTE);

export function hourText(f: Intl.DateTimeFormat, zone: Zone, ms: number): string {
  const local = ms + zone.offset(ms) * MINUTE;
  for (const part of f.formatToParts(local)) if (part.type === "hour") return part.value;
  return f.format(local);
}

/** The screen reader sentence for a moment (spec §9). */
export function valueText(m: SundialMoment, time: (ms: number) => string): string {
  const deg = Math.round(m.altitude);
  const up = m.altitude > 0;
  if (m.polar === "night") return `${m.formatted}. The sun stays down all day today.`;
  if (m.polar === "day")
    return `${m.formatted}. The sun stays up all day today; it's ${deg}° up, in the ${compass(m.azimuth)}.`;
  if (up) return `${m.formatted}. The sun is ${deg}° up, in the ${compass(m.azimuth)}.`;
  if (m.sunrise !== null && m.time < m.sunrise)
    return `${m.formatted}. The sun is down; it rises at ${time(m.sunrise)}.`;
  if (m.sunset !== null && m.time >= m.sunset) return `${m.formatted}. The sun is down; it set at ${time(m.sunset)}.`;
  return `${m.formatted}. The sun is down.`;
}

/** What the built-in caption says after the time and place: why the sun is missing, when it is. */
export function captionExtra(m: SundialMoment, nextSunrise: number | null, time: (ms: number) => string): string {
  let extra = "";
  if (m.polar === "night") extra = ". The sun stays down all day today.";
  else if (m.polar === "day") extra = ". The sun stays up all day today.";
  else if (m.altitude <= 0) {
    if (m.sunrise !== null && m.time < m.sunrise) extra = `. The sun comes back at ${time(m.sunrise)}.`;
    else if (nextSunrise !== null) extra = `. The sun comes back tomorrow at ${time(nextSunrise)}.`;
    else if (m.sunset !== null) extra = `. The sun set at ${time(m.sunset)}.`;
  }
  return extra;
}
