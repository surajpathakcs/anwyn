import { useMemo, useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { srOnly } from "../internal/sr-only";
import { Hours } from "./hours";
import { List } from "./list";
import { Month } from "./month";
import { AHEAD } from "./range";
import { Toolbar } from "./toolbar";
import type { EventCalendarProps } from "./types";
import { useCalendar } from "./use-calendar";
import { usePage } from "./use-page";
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
  step = 15,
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
  const { say, words, view, unsure, date, today, rows } = page;
  const asked = { events, onMove, onCreate, onOpen, hours: [from, to] as const, scrollTo, step };
  const calendar = useCalendar(asked, page, { frame, body, layer });
  const { items, layout, days, active, moves, pointer, keys, opensDays, toToday, toView } = calendar;

  const reach = { active: active?.key, lifted: moves.lifted?.id ?? null };
  const [movable, opens] = [onMove !== undefined, onOpen !== undefined];
  const look = useMemo(
    () => ({ words, kind: say.event, helpId: `${id}-help`, movable, opens }),
    [words, say.event, id, movable, opens],
  );
  const title = date === null || !rows ? "\u00a0" : words.title(view, date, days);
  const shared = { look, say, reach, today, opensDays };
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
      <div className="anwyn-cal-in">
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
                data-anwyn-makes={onCreate ? "" : undefined}
                onPointerDown={pointer.onPointerDown}
                onClick={pointer.onClick}
                onKeyDown={keys.onKeyDown}
                onFocus={keys.onFocus}
                onBlur={keys.onBlur}
              >
                {layout.kind === "month" ? (
                  <Month layout={layout} date={date} acts={opensDays || onCreate !== undefined} {...shared} />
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
    </div>
  );
}
