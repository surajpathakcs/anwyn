import type { ComponentPropsWithRef, ReactNode } from "react";

/** What `onBook` is given. */
export interface BookingChoice {
  /** When it starts, as an ISO instant: "2026-12-29T09:00:00Z". */
  start: string;
  /** When it ends, as an ISO instant. */
  end: string;
  /** The zone the times were shown in, such as "Asia/Kathmandu". */
  timeZone: string;
  /** What your own fields held. */
  data: FormData;
}

/** The words Booking shows and says. */
export interface BookingLabels {
  /** Default "Previous month". */
  previous: string;
  /** Default "Next month". */
  next: string;
  /** The month's name while the times are open. Default "Back to the month". */
  back: string;
  /** Default "Nothing free this month". */
  nothing: string;
  /** The button to the next month that has times. Default "Next free month". */
  nextFree: string;
  /** Default "Looking for free times". */
  loading: string;
  /** The line under the month. Default "30 min". */
  duration: (minutes: number) => string;
  /** Said after a free day's date. Default "4 times free". */
  free: (count: number) => string;
  /** Default "Morning". */
  morning: string;
  /** Default "Afternoon". */
  afternoon: string;
  /** Default "Evening". */
  evening: string;
  /** Default "No times". */
  noTimes: string;
  /** Between the start and the end of the summary. Default "to". */
  to: string;
  /** Default "Change". */
  change: string;
  /** Default "Confirm". */
  confirm: string;
  /** The button while `onBook` runs. Default "Booking…". */
  booking: string;
  /** Default "Booked". */
  booked: string;
  /** Default "That time has just gone. Please choose another.". */
  gone: string;
  /** The line at the bottom. Default "Times in Kathmandu (GMT+5:45)". */
  zone: (name: string) => string;
  /** The name of the zone's list. Default "Time zone". */
  zoneLabel: string;
}

export interface BookingProps extends Omit<ComponentPropsWithRef<"div">, "children" | "title"> {
  /** The free starts as ISO instants with a zone: "2026-12-29T09:00:00Z". Any order. */
  slots: readonly string[];
  /** How long one booking lasts, in minutes. */
  duration: number;
  /** What is booked: "Introductory call". */
  title: string;
  /** Books it. Reject if the time is gone. */
  onBook: (choice: BookingChoice) => Promise<void>;
  /** Your own fields for the last step, such as name and e-mail. */
  children?: ReactNode;
  /** The month shown, "2026-12", if you keep track of it yourself. */
  month?: string;
  /** The month to start on. Default the first free slot's. */
  defaultMonth?: string;
  /** Called when the month is changed. */
  onMonthChange?: (month: string) => void;
  /** Says the slots are still on their way. Default `false`. */
  loading?: boolean;
  /** The zone to show times in. Default the visitor's own. */
  timeZone?: string;
  /** How dates and times are written. Default the page's `lang`, else "en-GB". */
  locale?: string;
  /** The first day of the week, 0 for Sunday. Default from the locale. */
  weekStart?: number;
  /** Your own words. */
  labels?: Partial<BookingLabels>;
  /** Which palette it uses. Default "auto". */
  theme?: "auto" | "light" | "dark";
}
