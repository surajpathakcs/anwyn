import type { ReactElement } from "react";
import type { Item } from "./items";
import type { TimeWords } from "./time-words";
import type { EventCalendarLabels, EventCalendarProps } from "./types";

interface ListProps {
  days: readonly number[];
  items: readonly Item[];
  words: TimeWords;
  say: EventCalendarLabels;
  today: number | null;
  onOpen: EventCalendarProps["onOpen"];
}

/** What's coming, by day: a real list, for phones and for reading. Something that lasts is told once, when it begins. */
export function List({ days, items, words, say, today, onOpen }: ListProps): ReactElement {
  const first = days[0];
  const byDay = days
    .map((day) => ({
      day,
      here: items
        .filter((item) => Math.max(item.first, first) === day && item.last >= first)
        .sort((a, b) => Number(b.bar) - Number(a.bar)),
    }))
    .filter(({ here }) => here.length > 0);
  if (byDay.length === 0)
    return (
      <p className="anwyn-cal-none" data-land="" tabIndex={-1}>
        {say.empty}
      </p>
    );

  return (
    <ol role="list" className="anwyn-cal-list">
      {byDay.map(({ day, here }) => (
        <li key={day}>
          <h3
            className="anwyn-cal-listday"
            data-land=""
            tabIndex={-1}
            data-anwyn-today={day === today ? "" : undefined}
          >
            {words.day(day)}
          </h3>
          <ul role="list">
            {here.map((item) => (
              <li key={item.id}>
                <Row item={item} words={words} say={say} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function Row({ item, words, say, onOpen }: Pick<ListProps, "words" | "say" | "onOpen"> & { item: Item }): ReactElement {
  const { event } = item;
  const inside = (
    <>
      <span className="anwyn-cal-when">
        {item.allDay && item.first === item.last
          ? say.allDay
          : item.bar
            ? words.stay(item, item.allDay)
            : words.brief(item, false)}
      </span>
      <span className="anwyn-cal-what">
        <span className="anwyn-cal-name" dir="auto">
          {event.title}
        </span>
        {event.note ? (
          <span className="anwyn-cal-note" dir="auto">
            {event.note}
          </span>
        ) : null}
      </span>
    </>
  );
  const look = { className: "anwyn-cal-row", "data-tone": event.tone ?? "neutral" };
  return onOpen ? (
    <button type="button" {...look} onClick={() => onOpen(event)}>
      {inside}
    </button>
  ) : (
    <div {...look}>{inside}</div>
  );
}
