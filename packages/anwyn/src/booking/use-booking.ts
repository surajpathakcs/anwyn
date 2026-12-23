// Where a booking has got to, what follows from it, and every way of moving on.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { DayWords } from "../internal/day-context";
import { moveDay } from "../internal/day-keys";
import { firstOfMonth, isDay, monthGrid, monthOf, type Day, type Month } from "../internal/days";
import { clockOf, groupSlots, readSlots } from "./slots";
import type { BookingLabels, BookingProps } from "./types";
import { useZone } from "./use-zone";

type Step = "month" | "times" | "summary" | "done";
type Props = Pick<
  BookingProps,
  "slots" | "duration" | "onBook" | "month" | "defaultMonth" | "onMonthChange" | "loading" | "timeZone"
>;

const realMonth = (month: string | undefined): Month => (month && isDay(`${month}-01`) ? month : "");
const instant = (at: number): string => new Date(at).toISOString().replace(".000Z", "Z");

export function useBooking(props: Props, labels: BookingLabels, tongue: DayWords, focusOn: (selector: string) => void) {
  const { slots, duration, onBook, month, defaultMonth, onMonthChange, loading, timeZone } = props;
  const { words } = tongue;
  const { now, zone, pick: pickZone } = useZone(timeZone);
  const minutes = Number.isFinite(duration) && duration >= 1 ? Math.round(duration) : 30;

  const [step, setStep] = useState<Step>("month");
  const [day, setDay] = useState<Day>("");
  const [at, setAt] = useState<number | null>(null);
  const [gone, setGone] = useState<ReadonlySet<number>>(new Set());
  const [refused, setRefused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [moved, setMoved] = useState<Month>("");
  const [focused, setFocused] = useState<Day>("");
  const [said, setSaid] = useState("");

  const open = readSlots(slots).filter((time) => time > now && !gone.has(time));
  const free = groupSlots(open, zone);
  const read = clockOf(zone);
  const today = now ? read(now).day : "";
  const days = [...free.keys()];
  const first = days.length ? monthOf(days[0]) : "";
  const shown = realMonth(month) || moved || realMonth(defaultMonth) || first || monthOf(today);
  const floor = today ? monthOf(today) : first;
  const inMonth = days.filter((d) => monthOf(d) === shown);
  const later = days.find((d) => monthOf(d) > shown);
  const weeks = shown ? monthGrid(shown, tongue.weekStart) : [];
  const row = day ? weeks.findIndex((week) => week.includes(day)) : -1;
  // A month changed from outside leaves no week to keep.
  const view: Step = step === "times" && row < 0 ? "month" : step;
  const roving =
    [focused, day, today].find((d) => d && monthOf(d) === shown) ??
    (inMonth.length ? inMonth[0] : shown ? firstOfMonth(shown) : "");
  const times = free.get(day) ?? [];

  const from = useRef<DOMRect | null>(null);
  const running = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const show = (to: Month): void => {
    setMoved(to);
    const none = !days.some((d) => monthOf(d) === to);
    setSaid(none && !loading ? `${words.title(to)}. ${labels.nothing}` : words.title(to));
    onMonthChange?.(to);
  };

  const press = (next: Day): void => {
    setDay(next);
    setFocused(next);
    setMoved(shown);
    setStep("times");
    setRefused(false);
    setSaid("");
    focusOn(".anwyn-book-date");
  };
  const toMonth = (): void => {
    setStep("month");
    setRefused(false);
    setSaid("");
    focusOn(`[data-anwyn-day="${day}"]`);
  };
  const pick = (time: number, button: HTMLElement): void => {
    from.current = button.getBoundingClientRect();
    setAt(time);
    setStep("summary");
    setRefused(false);
    setSaid("");
    focusOn(".anwyn-book-what");
  };
  const change = (): void => {
    if (running.current || at === null) return;
    setDay(read(at).day);
    setMoved(monthOf(read(at).day));
    setStep("times");
    focusOn(`[data-anwyn-at="${at}"]`);
  };

  const book = async (data: FormData, start: number): Promise<void> => {
    running.current = true;
    setBusy(true);
    try {
      await onBook({ start: instant(start), end: instant(start + minutes * 60_000), timeZone: zone, data });
      if (!alive.current) return;
      setStep("done");
      setSaid(labels.booked);
      focusOn(".anwyn-book-what");
    } catch {
      if (!alive.current) return;
      const back = read(start).day;
      const left = (free.get(back) ?? []).some((slot) => slot.at !== start);
      setGone((old) => new Set(old).add(start));
      setDay(back);
      setMoved(monthOf(back));
      setStep("times");
      setRefused(true);
      setSaid(left ? labels.gone : `${labels.gone} ${labels.noTimes}`);
      focusOn(".anwyn-book-date");
    }
    running.current = false;
    setBusy(false);
  };

  // The chosen instant stays; the day it is called may not.
  const changeZone = (next: string): void => {
    pickZone(next);
    const anchor = step === "times" ? times.at(0)?.at : (at ?? undefined);
    if (anchor === undefined || step === "month") return;
    const moves = clockOf(next)(anchor).day;
    setDay(moves);
    setMoved(monthOf(moves));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const current = (event.target as HTMLElement).dataset.anwynDay;
    if (!current) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const min = floor ? firstOfMonth(floor) : undefined;
    const way = { shift: event.shiftKey, weekStart: tongue.weekStart, rtl, min };
    const to = moveDay(event.key, current, way);
    if (to === null) return;
    event.preventDefault();
    setFocused(to);
    focusOn(`[data-anwyn-day="${to}"]`);
    if (view === "times" && !weeks[row].includes(to)) setStep("month");
    if (monthOf(to) !== shown) show(monthOf(to));
  };

  /** The box of the time just pressed, handed over once. */
  const takeStart = (): DOMRect | null => {
    const start = from.current;
    from.current = null;
    return start;
  };

  return {
    view,
    zone,
    minutes,
    today,
    shown,
    floor,
    free,
    open,
    inMonth,
    later,
    row,
    day,
    at,
    atDay: at === null ? "" : read(at).day,
    times,
    roving: view === "times" && !weeks[row].includes(roving) ? day : roving,
    refused,
    busy,
    said,
    show,
    press,
    toMonth,
    pick,
    change,
    changeZone,
    onKeyDown,
    takeStart,
    /** Shows a later month and goes to its first free day. */
    jump: (to: Day): void => {
      show(monthOf(to));
      setFocused(to);
      focusOn(`[data-anwyn-day="${to}"]`);
    },
    submit: (data: FormData): void => {
      if (!running.current && view === "summary" && at !== null) void book(data, at);
    },
  };
}

export type BookingState = ReturnType<typeof useBooking>;
