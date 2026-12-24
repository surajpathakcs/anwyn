"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { EventCalendar, type CalendarEvent, type EventCalendarSpan } from "anwyn/event-calendar";
import "anwyn/event-calendar.css";
import { todayHere, weekAround } from "./week";

const never = () => () => undefined;

/** "Friday 09:45", from "2026-12-25T09:45". */
function said({ start }: EventCalendarSpan): string {
  const [day, clock] = start.split("T");
  const name = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return `${name.format(new Date(`${day}T00:00Z`))}${clock ? ` at ${clock}` : ""}`;
}

export function EventCalendarDemo() {
  const today = useSyncExternalStore(never, todayHere, () => "");
  const planned = useMemo(() => (today ? weekAround(today) : []), [today]);
  const [changed, setChanged] = useState<Record<string, EventCalendarSpan>>({});
  const [added, setAdded] = useState<CalendarEvent[]>([]);
  const [told, setTold] = useState("Move something, pull its edge, or draw on an empty time.");
  const events = [...planned, ...added].map((event) => ({ ...event, ...changed[event.id] }));

  return (
    <div className="mt-12">
      <EventCalendar
        label="The guest house"
        locale="en-GB"
        events={events}
        onMove={(event, change) => {
          setChanged((now) => ({ ...now, [event.id]: change }));
          setTold(`${event.title}: now ${said(change)}. It was ${said(event)}.`);
        }}
        onCreate={(span) => {
          setAdded((now) => [...now, { id: `new ${now.length}`, title: "Something new", tone: "moss", ...span }]);
          setTold(`Something new: ${said(span)}.`);
        }}
        onOpen={(event) => setTold(`${event.title}, ${said(event)}.${event.locked ? " This one stays put." : ""}`)}
      />
      <p className="mt-3 text-sm text-muted">{told}</p>
    </div>
  );
}
