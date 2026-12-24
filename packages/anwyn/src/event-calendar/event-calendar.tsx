import { useMemo, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { srOnly } from "../internal/sr-only";
import { Hours } from "./hours";
import { itemsOf } from "./items";
import { layoutOf } from "./layout";
import { List } from "./list";
import { Month } from "./month";
import { nowStamp } from "./now";
import { AHEAD } from "./range";
import { minuteOf } from "./stamps";
import { Toolbar } from "./toolbar";
import type { EventCalendarProps, EventCalendarView } from "./types";
import { useGlide } from "./use-glide";
import { useKeys } from "./use-keys";
import { useMoves } from "./use-moves";
import { usePage } from "./use-page";
import { usePointer } from "./use-pointer";
import { useStops } from "./use-stops";
import { Waiting } from "./waiting";

/** The week or month a business runs on. An event is a thing you can pick up, by mouse, finger or keys. */
export function EventCalendar({
  events,
  label,
  view: givenView,
  defaultView,
  onViewChange,
  views,
  date: givenDate,
  defaultDate,
  onDateChange,
  onMove,
  onCreate,
  onOpen,
  hours: [from, to] = [0, 24],
  scrollTo = 8,
  step: askedStep = 15,
  weekStart,
  days: weekdays,
  locale,
  labels,
  theme = "auto",
  className,
  ...rest
}: EventCalendarProps): ReactElement {
  const id = useDomId("anwyn-cal");
  const frame = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const dated = { view: givenView, defaultView, onViewChange, views, date: givenDate, defaultDate, onDateChange };
  const page = usePage({ ...dated, weekStart, days: weekdays, locale, labels }, frame);
  const { say, words, view, unsure, date, today, rows, setDate, setView } = page;
  const step = Math.min(60, Math.max(5, Math.round(askedStep) || 15));
  const days = rows?.flat() ?? [];

  const moves = useMoves({ events, onMove }, say, words);
  const { drafts } = moves;
  const items = useMemo(() => itemsOf(events, drafts), [events, drafts]);
  if (items.length < events.length)
    warnOnce("event-calendar-times", 'EventCalendar left out an event: write its times like "2026-12-24T09:30".');
  const empties = onCreate !== undefined;
  const layout = useMemo(
    () => (rows && view !== "list" ? layoutOf(view, rows, items, [from, to], empties) : null),
    [view, rows, items, from, to, empties],
  );
  const { active, setAim, day } = useStops(layout, days, today, scrollTo);
  const rules = { step, hours: layout?.kind === "hours" ? layout.hours : ([0, 24] as const) };

  /** The nearest thing to a view of one day that there is. */
  const near = (["day", "list"] as const).find((one) => page.views.includes(one));
  const openDay = (on: number): void => {
    if (near) setView(near, on);
  };
  const pointer = usePointer({ items, rules, words, moves, onMove, onCreate, onOpen, openDay }, body, layer);
  const { create, carry, flying } = pointer;
  const keys = useKeys(
    {
      page,
      items,
      stops: layout?.stops ?? null,
      active,
      setAim,
      rules,
      moves,
      onMove,
      onOpen,
      onCreate,
      create,
      openDay,
      morning: scrollTo * 60,
    },
    body,
  );
  useGlide(body, items, page.key, carry, flying);

  const toToday = (): void => {
    if (today === null) return;
    setAim(null);
    setDate(today);
    const scroller = body.current?.querySelector("[data-scroll]");
    const canvas = scroller?.querySelector("[data-area=hours]");
    if (!scroller || !canvas || !("scrollTo" in scroller)) return;
    const hour = canvas.getBoundingClientRect().height / (rules.hours[1] - rules.hours[0]);
    scroller.scrollTo({ top: (minuteOf(nowStamp()) / 60 - rules.hours[0] - 2) * hour, behavior: "smooth" });
  };
  const toView = (to: EventCalendarView): void => setView(to, day ?? undefined);

  const reach = { active: active?.key, lifted: keys.lifted };
  const [movable, opens] = [onMove !== undefined, onOpen !== undefined];
  const look = useMemo(
    () => ({ words, kind: say.event, helpId: `${id}-help`, movable, opens }),
    [words, say.event, id, movable, opens],
  );
  const title = date === null || !rows ? "\u00a0" : words.title(view, date, days);
  const shared = { look, say, reach, today };
  const listDays = unsure && date !== null ? Array.from({ length: AHEAD }, (_, i) => date + i) : days;

  return (
    <div
      role="group"
      aria-label={label}
      {...rest}
      className={cx("anwyn-cal", className)}
      data-anwyn-theme={theme}
      data-view={unsure ? undefined : view}
      data-anwyn-unsure={unsure ? "" : undefined}
    >
      <Toolbar page={page} title={title} id={id} onToday={toToday} onView={toView} />
      <div ref={frame} className="anwyn-cal-frame">
        <div
          key={layout?.kind ?? "list"}
          id={`${id}-page`}
          className="anwyn-cal-page"
          data-page=""
          role={page.views.length > 1 ? "tabpanel" : undefined}
          aria-labelledby={page.views.length > 1 ? `${id}-${view}` : undefined}
        >
          {date === null ? <Waiting page={page} hours={[from, to]} /> : null}
          {layout && date !== null ? (
            <div
              ref={body}
              className="anwyn-cal-body"
              // Its arrow keys are its own, so a screen reader has to let them through.
              role="application"
              aria-label={`${label}, ${title}`}
              tabIndex={active ? undefined : 0}
              data-anwyn-makes={empties ? "" : undefined}
              onPointerDown={pointer.onPointerDown}
              onClick={pointer.onClick}
              onKeyDown={keys.onKeyDown}
              onFocus={keys.onFocus}
              onBlur={keys.onBlur}
            >
              {layout.kind === "month" ? (
                <Month layout={layout} date={date} {...shared} />
              ) : (
                <Hours layout={layout} date={date} active={active} scrollTo={scrollTo} {...shared} />
              )}
            </div>
          ) : null}
          {date !== null && (view === "list" || unsure) ? (
            <List days={listDays} items={items} words={words} say={say} today={today} onOpen={onOpen} />
          ) : null}
        </div>
      </div>
      {/* Filled by hand with the event in the air. */}
      <div ref={layer} className="anwyn-cal-layer" popover="manual" aria-hidden="true" />
      <span id={`${id}-help`} hidden>
        {say.help}
      </span>
      <span role="status" style={srOnly}>
        {moves.heard}
      </span>
    </div>
  );
}
