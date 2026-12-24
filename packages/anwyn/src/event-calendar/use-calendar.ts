// What the calendar knows and does, for the page it's drawn on: where everything is, and what presses and keys do.
import { useMemo, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { warnOnce } from "../internal/dev";
import { prefersReducedMotion } from "../internal/media";
import { itemsOf } from "./items";
import { layoutOf } from "./layout";
import { nowStamp } from "./now";
import { dayLeft, hourTop } from "./scroll";
import { minuteOf } from "./stamps";
import type { EventCalendarProps, EventCalendarView } from "./types";
import { useGlide } from "./use-glide";
import { useKeys } from "./use-keys";
import { useLanding } from "./use-landing";
import { useMoves } from "./use-moves";
import type { Page } from "./use-page";
import { usePointer } from "./use-pointer";
import { useStops } from "./use-stops";

type Asked = Pick<EventCalendarProps, "events" | "onMove" | "onCreate" | "onOpen"> &
  Required<Pick<EventCalendarProps, "hours" | "scrollTo" | "step">>;

type Parts = Record<"frame" | "body" | "layer", RefObject<HTMLDivElement | null>>;

export function useCalendar(asked: Asked, page: Page, { frame, body, layer }: Parts) {
  const { events, onMove, onCreate, onOpen, scrollTo } = asked;
  const [from, to] = asked.hours;
  const { say, words, view, today, rows, setDate, setView } = page;
  const step = Math.min(60, Math.max(5, Math.round(asked.step) || 15));
  const days = rows?.flat() ?? [];

  const moves = useMoves({ events, onMove }, say, words);
  const { drafts } = moves;
  const items = useMemo(() => itemsOf(events, drafts), [events, drafts]);
  if (items.length < events.length)
    warnOnce("event-calendar-times", 'EventCalendar left out an event: write its times like "2026-12-24T09:30".');

  /** The day whose week is shown in full, until the page turns. */
  const [opened, setOpened] = useState<{ day: number; page: string } | null>(null);
  if (opened && opened.page !== page.key) setOpened(null);
  const openedDay = opened?.day ?? null;
  const heldId = moves.lifted?.id ?? null;
  const empties = onCreate !== undefined;
  const layout = useMemo(() => {
    const open = { days: openedDay === null ? [] : [openedDay], id: heldId };
    return rows && view !== "list" ? layoutOf(view, rows, items, [from, to], empties, open) : null;
  }, [view, rows, items, from, to, empties, openedDay, heldId]);
  const { active, setAim, day } = useStops(layout, days, today, scrollTo);
  const rules = { step, hours: layout?.kind === "hours" ? layout.hours : ([0, 24] as const) };

  /** The nearest thing to a view of one day that there is. */
  const near = (["day", "list"] as const).find((one) => page.views.includes(one));
  /** Opens a day in a view of its own, or without one shows the rest of it where it is. */
  const openDay = (on: number): void => {
    if (near) {
      setAim(null);
      setView(near, on);
      return;
    }
    const column = days.indexOf(on);
    const more = layout?.stops.of[column].findIndex((stop) => stop.key.startsWith("m:")) ?? -1;
    if (!rows || more < 0) return;
    // The first that was hidden takes the place of the button.
    const whole = layoutOf(view, rows, items, [from, to], empties, { days: [on], id: null });
    setOpened({ day: on, page: page.key });
    setAim({ day: on, key: whole.stops.of[column].at(more)?.key, at: -1 });
  };

  const landing = useLanding(body, frame);
  const pointer = usePointer({ items, rules, words, moves, onMove, onCreate, onOpen, openDay }, body, layer);
  const { create, carry, flying } = pointer;
  const does = { onMove, onOpen, onCreate, create, openDay, morning: scrollTo * 60 };
  const stops = layout?.stops ?? null;
  const keys = useKeys({ page, items, stops, active, setAim, rules, moves, landing, ...does }, body);
  useGlide(body, items, page.key, carry, flying);

  const toToday = (): void => {
    if (today === null) return;
    flushSync(() => {
      setAim(null);
      setDate(today);
    });
    const scroller = body.current?.querySelector("[data-scroll]");
    if (!scroller || !("scrollTo" in scroller)) return;
    scroller.scrollTo({
      top: hourTop(scroller, minuteOf(nowStamp()) / 60 - 2),
      left: dayLeft(scroller, today) ?? scroller.scrollLeft,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  return {
    items,
    layout,
    days,
    active,
    moves,
    pointer,
    keys,
    /** Whether a day opens in another view than this one. */
    opensDays: near !== undefined && near !== view,
    toToday,
    toView: (next: EventCalendarView): void => setView(next, day ?? undefined),
  };
}
