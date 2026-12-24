import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

export type EventCalendarView = "day" | "week" | "month" | "list";
export type CalendarEventTone = "neutral" | "moss" | "rust" | "slate" | "straw" | "heather";

/** One thing in the calendar. Its times are what a clock on the wall there would say: no time zone, no `Date`. */
export interface CalendarEvent {
  /** A stable, unique id. */
  id: string;
  title: string;
  /** "2026-12-24T09:30", or "2026-12-24" for an event that lasts all day. */
  start: string;
  /** Written like `start`, and not included: all day on the 24th ends on "2026-12-25". */
  end: string;
  /** Its colour. Default "neutral". */
  tone?: CalendarEventTone;
  /** A second line, shown where there's room and read with its name. */
  note?: string;
  /** Can be opened, but not moved. */
  locked?: boolean;
}

/** From when to when, written like an event's own times. `end` is not included. */
export interface EventCalendarSpan {
  start: string;
  end: string;
}

/** What it says, for translating. Days and times come from `locale`. */
export interface EventCalendarLabels {
  /** The views' names. Default "Day", "Week", "Month" and "List". */
  day: string;
  week: string;
  month: string;
  list: string;
  /** Names the row of views. Default "View". */
  views: string;
  /** Default "Today". */
  today: string;
  /** The arrows. Default "Earlier" and "Later". */
  earlier: string;
  later: string;
  /** Beside the row of events that last all day. Default "All day". */
  allDay: string;
  /** Default "3 more". */
  more: (count: number) => string;
  /** That button's name. Default "3 more on Thursday 24 December". */
  moreOn: (count: number, day: string) => string;
  /** Shown in an empty list. Default "Nothing planned". */
  empty: string;
  /** What an event is called. Default "event". */
  event: string;
  /** Joins two times or days. Default "9:45 to 10:45". */
  span: (from: string, to: string) => string;
  /** An empty time's name. Default "Thursday 24 December, 09:00, free". */
  free: (when: string) => string;
  /** How to move an event, read with it. */
  help: string;
  /** Said when an event is lifted, moved, put down, put back or can't be moved. */
  lifted: (title: string, when: string) => string;
  moved: (title: string, when: string) => string;
  dropped: (title: string, when: string) => string;
  returned: (title: string, when: string) => string;
  refused: (title: string, when: string) => string;
  locked: (title: string) => string;
}

export interface EventCalendarProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange" | "onSelect"> {
  /** What's in it, in any order. */
  events: readonly CalendarEvent[];
  /** Its name for screen readers, such as "The guest house". */
  label: string;
  /** The view shown, if you keep it yourself. */
  view?: EventCalendarView;
  /** The view it starts with. Default "week", or "list" where it's narrower than 30rem. */
  defaultView?: EventCalendarView;
  onViewChange?: (view: EventCalendarView) => void;
  /** The views to choose from. Default all four. */
  views?: readonly EventCalendarView[];
  /** Any day in what's shown, such as "2026-12-24", if you keep it yourself. */
  date?: string;
  /** The day it starts with. Default the visitor's today, which a server can't know: give one to have it in the HTML. */
  defaultDate?: string;
  onDateChange?: (date: string) => void;
  /**
   * Makes events movable. Called when one is put down, with its new times: put them in `events`. Return a promise and
   * it stays there meanwhile; if that is rejected it glides back and says so. Anything else you return is ignored.
   */
  onMove?: (event: CalendarEvent, change: EventCalendarSpan) => unknown;
  /** Makes empty time something to press or draw on. */
  onCreate?: (span: EventCalendarSpan) => void;
  /** Called when an event is pressed, or Enter is pressed on it. */
  onOpen?: (event: CalendarEvent) => void;
  /** The hours a day holds. An event that starts outside them widens the day. Default [0, 24]. */
  hours?: readonly [number, number];
  /** The hour at the top when it opens. Default 8. */
  scrollTo?: number;
  /** Times go by this many minutes, 5 to 60. Default 15. */
  step?: number;
  /** The first day of the week, 0 for Sunday. Default: the locale's. */
  weekStart?: number;
  /** The weekdays shown, 0 for Sunday: [1, 2, 3, 4, 5] leaves out weekends. Default all. */
  days?: readonly number[];
  /** Such as "en-GB". Default the page's own language. */
  locale?: string;
  labels?: Partial<EventCalendarLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
