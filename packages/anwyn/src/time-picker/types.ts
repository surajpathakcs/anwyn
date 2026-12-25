import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface TimeLabels {
  /** Names the button that opens the times, and what it opens, before the field's label. */
  open: string;
  /** The button that shuts the wheels and keeps the time as it was. */
  close: string;
  /** The button that takes the time the wheels show. */
  done: string;
  /** Names the wheel of hours. */
  hours: string;
  /** Names the wheel of minutes. */
  minutes: string;
  /** Names the choice between morning and afternoon. */
  period: string;
  /** Said when what was typed isn't a time. */
  invalid: string;
  /** Said when the form is sent without a required time. */
  missing: string;
  /** Said when a time is outside `min` and `max`, each written as the field writes times, or null if not set. */
  outside: (min: string | null, max: string | null) => string;
}

/** `className`, `style`, `ref` and all other props go to the root `<div>`. */
export interface TimePickerProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue" | "onChange"> {
  /** What the time is for. */
  label: string;
  /** The time, as "14:30", or "" for none, if you keep track of it yourself. */
  value?: string;
  /** The time to start with. Default none. */
  defaultValue?: string;
  /** Called with "14:30", or "" once the field is emptied. */
  onValueChange?: (value: string) => void;
  /** The earliest time, as "09:00". If it's later than `max`, the range runs past midnight. */
  min?: string;
  /** The latest time. */
  max?: string;
  /** Minutes between the times offered. A time in between can still be typed. Default 5. */
  step?: number;
  /** Writes times with am and pm, or without. Default: as the locale does. */
  hour12?: boolean;
  /** How times are written and read. Default: the page's `lang`, else "en-GB". */
  locale?: string;
  /** The field's name in a form. It is sent as "14:30". */
  name?: string;
  /** A form can't be sent without it. Default false. */
  required?: boolean;
  /** Turns it off. Default false. */
  disabled?: boolean;
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. */
  error?: string | null;
  /** The words it says. Give the ones you want to change. */
  labels?: Partial<TimeLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
