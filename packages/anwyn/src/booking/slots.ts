// Free starts as instants, and the days and clock times they fall on in a zone. Pure.
import { isDay, makeDay, type Day } from "../internal/days";
import { warnOnce } from "../internal/dev";

export interface Slot {
  /** Milliseconds since 1970. */
  at: number;
  /** 0 to 23, in the zone. */
  hour: number;
}

export type Part = "morning" | "afternoon" | "evening";

// Without "Z" or an offset a time means something else on every machine, so it isn't taken.
const INSTANT = /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)$/;

/** The instants in order, without doubles or anything that isn't one. */
export function readSlots(slots: readonly string[]): number[] {
  const all = new Set<number>();
  for (const text of slots) {
    const at = INSTANT.test(text) && isDay(text.slice(0, 10)) ? Date.parse(text) : NaN;
    if (Number.isNaN(at)) warnOnce(`booking-slot-${text}`, `Booking: "${text}" is not an ISO instant.`);
    else all.add(at);
  }
  return [...all].sort((a, b) => a - b);
}

/** The zone if `Intl` knows it, else UTC. */
export function knownZone(zone: string): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone;
  } catch {
    warnOnce(`booking-zone-${zone}`, `Booking: "${zone}" is not a time zone. Using UTC.`);
    return "UTC";
  }
}

/** Reads the day and the hour of an instant in a zone. */
export function clockOf(zone: string): (at: number) => { day: Day; hour: number } {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    calendar: "gregory",
    numberingSystem: "latn",
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
  });
  return (at) => {
    const found: Partial<Record<string, number>> = {};
    for (const part of format.formatToParts(at)) found[part.type] = Number(part.value);
    const { year = 0, month = 0, day = 0, hour = 0 } = found;
    return { day: makeDay(year, month, day), hour };
  };
}

/** The slots under the day each falls on in the zone, days and times in order. */
export function groupSlots(times: readonly number[], zone: string): Map<Day, Slot[]> {
  const read = clockOf(zone);
  const days = new Map<Day, Slot[]>();
  for (const at of times) {
    const { day, hour } = read(at);
    const list = days.get(day);
    if (list) list.push({ at, hour });
    else days.set(day, [{ at, hour }]);
  }
  return days;
}

export const partOfDay = (hour: number): Part => (hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening");

/** "GMT+5:45" at that instant. */
export function offsetOf(at: number, zone: string): string {
  const format = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" });
  const name = format.formatToParts(at).find((part) => part.type === "timeZoneName")?.value ?? "";
  // Some systems write no offset as "GMT+0".
  return name === "GMT+0" ? "GMT" : name;
}

// Browsers may still report a city's old spelling.
const CITIES: Partial<Record<string, string>> = {
  Katmandu: "Kathmandu",
  Calcutta: "Kolkata",
  Saigon: "Ho Chi Minh",
  Kiev: "Kyiv",
  Rangoon: "Yangon",
};

export function cityOf(zone: string): string {
  const last = zone.slice(zone.lastIndexOf("/") + 1);
  return CITIES[last] ?? last.replaceAll("_", " ");
}

/** "Kathmandu (GMT+5:45)", or the city alone when there is no instant to take the offset from. */
export function zoneName(zone: string, at: number | undefined): string {
  const city = cityOf(zone);
  const offset = at === undefined || zone === "UTC" ? "" : offsetOf(at, zone);
  return offset ? `${city} (${offset})` : city;
}

/** Clock times as the locale writes them. Two that read the same, when clocks go back, also say their offset. */
export function timesOf(times: readonly number[], locale: string, zone: string): string[] {
  const format = new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    timeStyle: "short",
    numberingSystem: "latn",
  });
  const plain = times.map((at) => format.format(at));
  return plain.map((text, i) =>
    plain.indexOf(text) === plain.lastIndexOf(text) ? text : `${text} ${offsetOf(times[i], zone)}`,
  );
}
