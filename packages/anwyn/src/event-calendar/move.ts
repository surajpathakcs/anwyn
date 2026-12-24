// The times an event would have where it's held, stretched or drawn. All in minutes. Pure.
import { DAY, dayOf, minuteOf, type Span } from "./stamps";

export const snap = (value: number, step: number): number => Math.round(value / step) * step;

export interface Rules {
  step: number;
  /** The hours of a day that are shown. */
  hours: readonly [number, number];
}

/** Which of `count` equal columns `x` is in: the nearest, when it's in none. */
export function columnAt(x: number, left: number, width: number, count: number, rtl: boolean): number {
  const part = Math.floor(((x - left) / width) * count);
  const column = Math.min(count - 1, Math.max(0, part));
  return rtl ? count - 1 - column : column;
}

/**
 * Carried so that it would begin at `minute` (not a whole one) of `day`. It keeps its length and lands on a step, or
 * exactly where it was when that's nearer. It begins within the hours shown and may run past midnight.
 */
export function carried(span: Span, day: number, minute: number, { step, hours }: Rules): Span {
  const length = span.end - span.start;
  const raw = day * DAY + minute;
  if (dayOf(span.start) === day && Math.abs(raw - span.start) < step / 2) return { ...span };
  const [open, shut] = [hours[0] * 60, hours[1] * 60];
  // A day that stops before midnight holds all of the event, if it can.
  const latest = hours[1] === 24 || length > shut - open ? shut - step : shut - length;
  const start = day * DAY + Math.max(open, Math.min(Math.floor(latest / step) * step, snap(minute, step)));
  return { start, end: start + length };
}

/** One edge pulled to `at`. The other stays, at least a step away. */
export function stretched(span: Span, edge: "start" | "end", at: number, step: number): Span {
  // Pulled a hair and let go, it's still the time it was.
  const to = Math.abs(at - span[edge]) < step / 2 ? span[edge] : snap(at, step);
  return edge === "end"
    ? { start: span.start, end: Math.max(to, Math.min(span.end, span.start + step)) }
    : { start: Math.min(to, Math.max(span.start, span.end - step)), end: span.end };
}

/** Drawn on empty time, from where it was pressed to where the pointer is, either way. */
export function drawn(from: number, to: number, step: number): Span {
  const first = Math.floor(from / step) * step;
  return to < first
    ? { start: snap(to, step), end: first + step }
    : { start: first, end: Math.max(first + step, snap(to, step)) };
}

/** An hour from `start`, or what's left of the day. */
export const hourFrom = (start: number, hours: readonly [number, number]): Span => ({
  start,
  end: Math.max(start + 5, Math.min(start + 60, dayOf(start) * DAY + hours[1] * 60)),
});

/** A press without drawing: an hour, from the half hour that was pressed. */
export function pressed(at: number, step: number, hours: readonly [number, number]): Span {
  const unit = 30 % step === 0 ? 30 : step;
  return hourFrom(Math.floor(at / unit) * unit, hours);
}

export const byDays = (span: Span, days: number): Span => ({
  start: span.start + days * DAY,
  end: span.end + days * DAY,
});

/** An edge pulled to a day, which it then includes. The time of day stays. */
export function stretchedDays(span: Span, edge: "start" | "end", day: number): Span {
  if (edge === "start") {
    const start = day * DAY + minuteOf(span.start);
    return { start: Math.min(start, span.end - DAY), end: span.end };
  }
  const by = (day - dayOf(span.end - 1)) * DAY;
  return { start: span.start, end: Math.max(span.start + DAY, span.end + by) };
}

export const drawnDays = (a: number, b: number): Span => ({
  start: Math.min(a, b) * DAY,
  end: (Math.max(a, b) + 1) * DAY,
});

/** Moved by a step with a key: to the next whole step from an odd time. Kept within the hours shown. */
export function stepped(span: Span, way: 1 | -1, { step, hours }: Rules): Span {
  const at = minuteOf(span.start);
  const next = way > 0 ? Math.floor(at / step + 1) * step : Math.ceil(at / step - 1) * step;
  const over = next < hours[0] * 60 || next > hours[1] * 60 - step;
  if (over && !(hours[0] === 0 && hours[1] === 24)) return { ...span };
  // Round the clock, it goes on into the day before or after.
  const by = next - at;
  return { start: span.start + by, end: span.end + by };
}

/** Its end moved by a step with a key. */
export function lengthened(span: Span, way: 1 | -1, step: number): Span {
  const next = way > 0 ? Math.floor(span.end / step + 1) * step : Math.ceil(span.end / step - 1) * step;
  return next < span.start + Math.min(step, 5) ? { ...span } : { start: span.start, end: next };
}

export const same = (a: Span, b: Span): boolean => a.start === b.start && a.end === b.end;
