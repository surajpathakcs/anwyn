import { useState, type ReactNode } from "react";
import { EventCalendar, type CalendarEvent, type EventCalendarProps } from "../../dist/event-calendar.js";

const start: CalendarEvent[] = [
  { id: "stay", title: "The Okafors", start: "2026-12-21", end: "2026-12-23", tone: "slate" },
  { id: "boiler", title: "Boiler", start: "2026-12-22T09:00", end: "2026-12-22T10:00", tone: "rust" },
  { id: "linen", title: "Linen", start: "2026-12-24T09:00", end: "2026-12-24T10:00" },
];

interface StageProps extends Pick<EventCalendarProps, "hours" | "views"> {
  /** Every move is turned down a moment later. */
  refuse?: boolean;
  view?: EventCalendarProps["defaultView"];
  date?: string;
  first?: CalendarEvent[];
}

export function Stage({ refuse = false, view, date = "2026-12-24", first = start, ...rest }: StageProps): ReactNode {
  const [events, setEvents] = useState(first);
  const [said, setSaid] = useState("");
  return (
    <div>
      <EventCalendar
        label="The house"
        locale="en-GB"
        defaultDate={date}
        defaultView={view}
        events={events}
        {...rest}
        onOpen={(event) => setSaid(`open ${event.id}`)}
        onCreate={(span) => setSaid(`create ${span.start} ${span.end}`)}
        onMove={(event, change) => {
          setSaid(`${event.id} ${change.start} ${change.end}`);
          if (refuse) return new Promise((_, no) => setTimeout(() => no(new Error("no")), 100));
          setEvents((now) => now.map((one) => (one.id === event.id ? { ...one, ...change } : one)));
          return undefined;
        }}
      />
      <p data-testid="said">{said}</p>
    </div>
  );
}
