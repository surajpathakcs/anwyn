// A day or a week by the hour: heads and the all-day strip stay at the top, the hours scroll beneath.
import { useRef, type ReactElement } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { Bars, type Reach } from "./bars";
import { Chip, numbers, vars, type ChipLook } from "./chip";
import type { HoursLayout } from "./layout";
import { Now } from "./now-line";
import { dayLeft, hourTop } from "./scroll";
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
  /** Whether a day opens in a view of its own. */
  opensDays: boolean;
}

export function Hours(props: HoursProps): ReactElement {
  const { layout, look, say, reach, active, today, date, scrollTo, opensDays } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const { days, hours, segments } = layout;
  const { words } = look;
  const empty = active?.key !== undefined && !/^[em]:/.test(active.key) ? active.key : null;
  const opening = useRef(scrollTo);

  // Once, before it's first seen. From then on it's where the visitor left it.
  useIsoLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = hourTop(scroller.current, opening.current) - 8;
  }, []);
  // The day it's about, whenever that's another one or there are more days beside it.
  useIsoLayoutEffect(() => {
    const left = scroller.current && dayLeft(scroller.current, date);
    if (scroller.current && left !== null) scroller.current.scrollLeft = left;
  }, [date, days.length]);

  const mark = (day: number) => (day === today ? "" : undefined);
  return (
    <div ref={scroller} className="anwyn-cal-scroll" data-scroll="" style={vars(numbers({ n: days.length }))}>
      <div className="anwyn-cal-head" data-head="">
        <div className="anwyn-cal-heads" aria-hidden="true">
          {days.map((day) => (
            <span
              key={day}
              className="anwyn-cal-day"
              data-open={opensDays ? day : undefined}
              data-anwyn-today={mark(day)}
            >
              {words.weekday(day)} <b>{words.date(day)}</b>
            </span>
          ))}
        </div>
        <span className="anwyn-cal-side" aria-hidden="true">
          {say.allDay}
        </span>
        <div
          className="anwyn-cal-strip"
          data-area="days"
          data-anwyn-tall={layout.rows > 8 ? "" : undefined}
          style={vars(numbers({ rows: layout.rows }))}
        >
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
