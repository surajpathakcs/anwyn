// Which days are shown and in which view: the props, or its own state without them.
import { useMemo, useRef, useState, type RefObject } from "react";
import { useDayWords } from "../internal/day-context";
import { dayOfSerial, isDay, serialOf } from "../internal/days";
import { useIsoLayoutEffect } from "../internal/ref";
import { LABELS } from "./labels";
import { useNowDay } from "./now";
import { rowsOf, turned, weekdaysOf, type Week } from "./range";
import { timeWordsOf } from "./time-words";
import { createTurn, type Turn } from "./turn";
import type { EventCalendarProps, EventCalendarView } from "./types";
import { useNarrow } from "./use-narrow";

const VIEWS: readonly EventCalendarView[] = ["day", "week", "month", "list"];

const serial = (day: string | undefined): number | null => (day !== undefined && isDay(day) ? serialOf(day) : null);

type PageProps = Omit<EventCalendarProps, "events" | "label">;

export function usePage(props: PageProps, frame: RefObject<HTMLDivElement | null>) {
  const { view: givenView, defaultView, onViewChange, date: givenDate, defaultDate, onDateChange } = props;
  const { locale, weekStart } = useDayWords(props.locale, props.weekStart);
  const { labels } = props;
  const say = useMemo(() => ({ ...LABELS, ...labels }), [labels]);
  const words = useMemo(() => timeWordsOf(locale, say), [locale, say]);
  const views = props.views && props.views.length > 0 ? props.views : VIEWS;
  const today = useNowDay();

  const [ownView, setOwnView] = useState(defaultView);
  const [ownDate, setOwnDate] = useState(defaultDate);
  const asked = givenView ?? ownView;
  const narrow = useNarrow(frame, asked === undefined);
  const allowed = (one: EventCalendarView): EventCalendarView => (views.includes(one) ? one : views[0]);
  const wide = allowed("week");
  const slim = allowed("list");
  const view = asked ?? (narrow ? slim : wide);
  /** Until it's measured the server's page holds both, and the stylesheet shows the right one. */
  const unsure = asked === undefined && narrow === null && slim !== wide;

  const date = serial(givenDate ?? ownDate) ?? today;
  const weekdays = weekdaysOf(props.days);
  const shownDays = weekdays.join();
  const week = useMemo((): Week => ({ weekStart, weekdays: shownDays.split(",").map(Number) }), [weekStart, shownDays]);
  const rows = useMemo(() => (date === null ? null : rowsOf(view, date, week)), [view, date, week]);

  const turn = useRef<Turn | null>(null);
  const key = `${view} ${rows ? `${rows[0][0]} ${rows.length}` : ""}`;
  useIsoLayoutEffect(() => {
    if (!frame.current) return;
    const own = createTurn(frame.current);
    turn.current = own;
    return () => own.dispose();
  }, [frame]);
  useIsoLayoutEffect(() => {
    turn.current?.update();
  }, [key]);

  const setDate = (to: number): void => {
    if (date === null || to === date || dayOfSerial(to) === "") return;
    const shown =
      rows?.flat().includes(to) && (view !== "month" || dayOfSerial(to).slice(0, 7) === dayOfSerial(date).slice(0, 7));
    if (!shown) turn.current?.note(to > date ? 1 : -1);
    setOwnDate(dayOfSerial(to));
    onDateChange?.(dayOfSerial(to));
  };
  const setView = (to: EventCalendarView, on?: number): void => {
    if (to !== view) {
      turn.current?.note(VIEWS.indexOf(to) < VIEWS.indexOf(view) ? 2 : -2);
      setOwnView(to);
      onViewChange?.(to);
    }
    if (on !== undefined && on !== date) {
      setOwnDate(dayOfSerial(on));
      onDateChange?.(dayOfSerial(on));
    }
  };

  return {
    say,
    words,
    views,
    view,
    unsure,
    today,
    date,
    week,
    rows,
    /** Changes when the page turns. */
    key,
    setDate,
    setView,
    go: (way: 1 | -1) => {
      if (date !== null) setDate(turned(view, date, way, week));
    },
  };
}

export type Page = ReturnType<typeof usePage>;
