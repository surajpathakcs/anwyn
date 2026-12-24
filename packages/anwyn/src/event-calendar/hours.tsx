// A day or a week by the hour: heads and the all-day strip stay at the top, the hours scroll beneath.
import { useRef, type ReactElement } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { Bars, type Reach } from "./bars";
import { Chip, numbers, vars, type ChipLook } from "./chip";
import { isRtl } from "./find";
import type { HoursLayout } from "./layout";
import { minutesOn, useNow } from "./now";
import { DAY } from "./stamps";
import type { Aim } from "./stops";
import type { EventCalendarLabels } from "./types";

interface HoursProps {
  layout: HoursLayout;
  look: ChipLook;
  say: EventCalendarLabels;
  reach: Reach;
  active: Aim | null;
  today: number | null;
  /** The day it's about, brought into sight when there's no room for all of them. */
  date: number;
  scrollTo: number;
}

/** Drawn on its own, so that a minute going by draws nothing else. */
function Now({ days, hours }: { days: readonly number[]; hours: readonly [number, number] }): ReactElement | null {
  const now = useNow();
  if (now === null) return null;
  const c = days.findIndex((day) => minutesOn(now, day) !== null);
  const t = c < 0 ? -1 : (minutesOn(now, days[c]) ?? 0) / 60 - hours[0];
  if (c < 0 || t < 0 || t > hours[1] - hours[0]) return null;
  return <div className="anwyn-cal-now" aria-hidden="true" style={vars(numbers({ c, t }))} />;
}

export function Hours({ layout, look, say, reach, active, today, date, scrollTo }: HoursProps): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const { days, hours, segments } = layout;
  const { words } = look;
  const empty = active?.key !== undefined && !/^[em]:/.test(active.key) ? active.key : null;
  const first = useRef({ scrollTo: scrollTo - hours[0], column: days.indexOf(date), count: days.length });

  // Once, before it's first seen. From then on it's where the visitor left it.
  useIsoLayoutEffect(() => {
    const el = scroller.current;
    const canvas = el?.querySelector<HTMLElement>("[data-area=hours]");
    if (!el || !canvas) return;
    const { column, count } = first.current;
    const hour = canvas.offsetHeight / Number(canvas.style.getPropertyValue("--hours"));
    el.scrollTop = Math.max(0, first.current.scrollTo) * hour - 8;
    if (el.scrollWidth > el.clientWidth + 1)
      el.scrollLeft = (isRtl(el) ? -1 : 1) * Math.max(0, column) * (canvas.offsetWidth / count);
  }, []);

  const mark = (day: number) => (day === today ? "" : undefined);
  return (
    <div ref={scroller} className="anwyn-cal-scroll" data-scroll="" style={vars(numbers({ n: days.length }))}>
      <div className="anwyn-cal-head" data-head="">
        <div className="anwyn-cal-heads" aria-hidden="true">
          {days.map((day) => (
            <span key={day} className="anwyn-cal-day" data-open={day} data-anwyn-today={mark(day)}>
              {words.weekday(day)} <b>{words.date(day)}</b>
            </span>
          ))}
        </div>
        <span className="anwyn-cal-side" aria-hidden="true">
          {say.allDay}
        </span>
        <div className="anwyn-cal-strip" data-area="days" style={vars(numbers({ rows: layout.rows }))}>
          {days.map((day) => (
            <div
              key={day}
              className="anwyn-cal-cell"
              data-cell={day}
              {...(empty === `a:${day}` && {
                role: "button",
                tabIndex: 0,
                "aria-label": say.free(`${words.day(day)}, ${say.allDay.toLowerCase()}`),
                "data-stop": `a:${day}`,
                "data-day": day,
                "data-at": -1,
              })}
            />
          ))}
          <Bars week={layout} look={look} say={say} reach={reach} />
        </div>
      </div>
      <div className="anwyn-cal-clock" aria-hidden="true">
        {Array.from({ length: hours[1] - hours[0] }, (_, i) => (
          <span key={i}>{i === 0 ? "" : words.hour(hours[0] + i)}</span>
        ))}
      </div>
      <div
        className="anwyn-cal-canvas"
        data-area="hours"
        data-days={days.join(" ")}
        data-hours={hours.join(" ")}
        style={vars(numbers({ hours: hours[1] - hours[0] }))}
      >
        {days.map((day, c) => (
          <div key={day} className="anwyn-cal-column" data-anwyn-today={mark(day)} style={vars(numbers({ c }))} />
        ))}
        {empty?.startsWith("s:") && active ? (
          <div
            key={empty}
            className="anwyn-cal-free"
            role="button"
            tabIndex={0}
            aria-label={say.free(`${words.day(active.day)}, ${words.time(Number(empty.slice(2)))}`)}
            data-stop={empty}
            data-day={active.day}
            data-at={active.at}
            style={vars(
              numbers({ c: days.indexOf(active.day), t: (Number(empty.slice(2)) - active.day * DAY) / 60 - hours[0] }),
            )}
          />
        ) : null}
        {segments.map(({ item, column, from, to, lane, wide, lanes, leads, opens, closes }) => (
          <Chip
            key={`${item.id}@${days[column] - item.first}`}
            item={item}
            look={look}
            shape="block"
            part={String(days[column] - item.first)}
            leads={leads}
            day={days[column]}
            at={from}
            tabs={reach.active === `e:${item.id}`}
            lifted={reach.lifted === item.id}
            opensHere={opens}
            closesHere={closes}
            short={to - from < 45}
            slim={lanes > 1}
            style={numbers({
              c: column,
              t: from / 60 - hours[0],
              h: (to - from) / 60,
              l: lane / lanes,
              w: wide / lanes,
            })}
          />
        ))}
        {/* Where a carried event would land: filled in by hand. */}
        {days.map((day, c) => (
          <div key={day} className="anwyn-cal-slot" data-slot="" aria-hidden="true" style={vars(numbers({ c }))}>
            <span className="anwyn-cal-name" />
            <span className="anwyn-cal-when" />
          </div>
        ))}
        <Now days={days} hours={hours} />
      </div>
    </div>
  );
}
