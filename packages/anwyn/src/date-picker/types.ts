import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";
import type { DateRange } from "./range";

export type { DateRange } from "./range";

/** The words the calendar and its fields say. */
export interface DateLabels {
  /** Names the button that opens the calendar, and the calendar. Default "Choose date". */
  open: string;
  /** Names the button that closes it on a phone. Default "Close". */
  close: string;
  /** Default "Previous month". */
  previous: string;
  /** Default "Next month". */
  next: string;
  /** Said after the month's name on the button that opens the months. Default "choose month and year". */
  months: string;
  /** Default "Earlier years". */
  earlier: string;
  /** Default "Later years". */
  later: string;
  /** Said after a day that is taken. Default "unavailable". */
  unavailable: string;
  /** Over the first field of a range. Default "From". */
  from: string;
  /** Over the last. Default "To". */
  to: string;
  /** Over the days while the first is asked for. Default "Choose the first day". */
  askFrom: string;
  /** Over them while the last is. Default "Choose the last day". */
  askTo: string;
  /** Empties both dates. Default "Clear". */
  clear: string;
  /** Beside that, when a stay has a least or a most. Default such as "2 to 14 nights". */
  nights: (least: number, most: number) => string;
  /** Shown when typed text isn't a date. Default "That doesn't read as a date". */
  invalid: string;
  /** Shown when a typed date can't be chosen. Default "That date can't be chosen". */
  refused: string;
  /** Why a day of a range can't be chosen: it's before `min`. Default such as "Choose 1 Apr 2027 or later". */
  tooEarly: (first: string) => string;
  /** It's after `max`. Default such as "Choose 31 Oct 2027 or earlier". */
  tooLate: (last: string) => string;
  /** It's taken. Default "That day is unavailable". */
  taken: string;
  /** A taken day comes before it. Default such as "18 May 2027 is unavailable, so end by then". */
  blocked: (day: string) => string;
  /** The shortest stay doesn't fit after it. Default such as "Fewer than 2 nights are free from that day". */
  noRoom: (least: number) => string;
  /** It's the first day again. Default "Choose a day after the first". */
  sameDay: string;
  /** The stay would be too short. Default such as "That's 1 night. The least is 2". */
  tooShort: (nights: number, least: number) => string;
  /** Or too long. Default such as "That's 20 nights. The most is 14". */
  tooLong: (nights: number, most: number) => string;
  /**
   * Shown when a required date is missing as the form is sent. Default "Please choose a date". For a range, `askFrom`
   * and `askTo` say it instead.
   */
  missing: string;
}

interface Shared {
  /** The first day that can be chosen, as "2026-12-23". */
  min?: string;
  /** The last. */
  max?: string;
  /** Says which days are taken. They are struck through. */
  isUnavailable?: (day: string) => boolean;
  /** How dates are written and read, such as "en-US". Default: the page's `lang`, else "en-GB". */
  locale?: string;
  /** The first day of the week, 0 (Sunday) to 6. Default: the locale's. */
  weekStart?: number;
  /** A price or a note under a day. */
  noteOf?: (day: string) => ReactNode;
  /** Any of the words it says. */
  labels?: Partial<DateLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

type RootProps = Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue" | "onChange">;

export interface CalendarProps extends Shared, RootProps {
  /** The chosen day, "" for none, if you keep track of it yourself. */
  value?: string;
  /** The day chosen to start with. Default none. */
  defaultValue?: string;
  /** Called with a day when it's chosen. */
  onValueChange?: (day: string) => void;
  /** The month to open on, as "2026-12", when no day is chosen. Default: this month, once in the browser. */
  defaultMonth?: string;
}

interface PickerShared extends Shared, RootProps {
  /** What is being asked for. */
  label: string;
  /** The field's name in a form. It is sent as "2026-12-23", or "" for none. */
  name?: string;
  /** A form can't be sent without it. Default false. */
  required?: boolean;
  /** Default false. */
  disabled?: boolean;
  /** What is wrong, if anything. */
  error?: string | null;
  /** The month the calendar opens on when nothing is chosen. Default: this month. */
  defaultMonth?: string;
}

export interface DatePickerProps extends PickerShared {
  /** The chosen day, "" for none, if you keep track of it yourself. */
  value?: string;
  /** The day chosen to start with. Default none. */
  defaultValue?: string;
  /** Called with the day when it changes. */
  onValueChange?: (day: string) => void;
}

/** `name` is sent as two fields, `name.from` and `name.to`. */
export interface DateRangePickerProps extends PickerShared {
  /** The chosen range, if you keep track of it yourself. "" for an end that isn't chosen. */
  value?: DateRange;
  /** The range to start with. Default none. */
  defaultValue?: DateRange;
  /** Called with the range when either end changes. */
  onValueChange?: (range: DateRange) => void;
  /** The fewest nights from the first day to the last. 0 lets them be the same day. Default 1. */
  minNights?: number;
  /** The most. Default no limit. */
  maxNights?: number;
}
