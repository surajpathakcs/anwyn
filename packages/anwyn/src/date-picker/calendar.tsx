import { useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { Board } from "./board";
import { isDay } from "../internal/days";
import type { CalendarProps } from "./types";
import { useToday } from "../internal/day-context";
import { useTongue } from "./use-context";

/** A month of days to choose one from. It slides the way you go, and one mark glides to the day you press. */
export function Calendar({ value, defaultValue = "", onValueChange, ...props }: CalendarProps): ReactElement {
  const [own, setOwn] = useState(defaultValue);
  const tongue = useTongue(props.locale, props.weekStart, props.labels);
  const today = useToday();
  const given = value ?? own;
  const chosen = isDay(given) ? given : "";

  return (
    <Board
      root={{ ...props, className: cx("anwyn-date", "anwyn-date-calendar", props.className) }}
      tongue={tongue}
      rules={{
        min: props.min,
        max: props.max,
        isUnavailable: props.isUnavailable,
        minNights: 0,
        maxNights: Infinity,
      }}
      chosen={{ from: chosen, to: "" }}
      isRange={false}
      today={today}
      defaultMonth={props.defaultMonth}
      noteOf={props.noteOf}
      onPick={(day) => {
        if (props.isUnavailable?.(day) || (props.min && day < props.min) || (props.max && day > props.max)) return;
        if (day === chosen) return;
        setOwn(day);
        onValueChange?.(day);
      }}
    />
  );
}
