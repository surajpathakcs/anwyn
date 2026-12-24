// Wall-clock times as whole minutes since 1 January 1970, counted without `Date` or a time zone. Pure.
import { dayOfSerial, isDay, serialOf } from "../internal/days";

/** Minutes in a day. Every day has as many: the clock on the wall doesn't know about summer time. */
export const DAY = 1440;

export interface Span {
  start: number;
  /** Not included. */
  end: number;
}

/** "2026-12-24T09:30", or a day alone for its midnight. Seconds are dropped. NaN when it can't be read. */
export function stampOf(text: string): number {
  const [day, ...clock] = text.split("T");
  if (clock.length > 1 || !isDay(day)) return NaN;
  if (clock.length === 0) return serialOf(day) * DAY;
  const time = /^(\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?$/.exec(clock[0]);
  if (!time) return NaN;
  const [hour, minute] = [Number(time[1]), Number(time[2])];
  if (minute > 59 || hour * 60 + minute > DAY) return NaN;
  return serialOf(day) * DAY + hour * 60 + minute;
}

export const dayOf = (stamp: number): number => Math.floor(stamp / DAY);
/** Minutes since that day's midnight. */
export const minuteOf = (stamp: number): number => stamp - dayOf(stamp) * DAY;

const two = (n: number): string => String(n).padStart(2, "0");

export function writeStamp(stamp: number, allDay: boolean): string {
  const day = dayOfSerial(dayOf(stamp));
  if (allDay) return day;
  const minute = minuteOf(stamp);
  return `${day}T${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
}

/** 0 is Sunday. */
export const weekdayOfSerial = (serial: number): number => (((serial + 4) % 7) + 7) % 7;
