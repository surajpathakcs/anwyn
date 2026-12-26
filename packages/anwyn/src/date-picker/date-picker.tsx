import { useState, type ReactElement } from "react";
import { useDomId } from "../internal/dom-id";
import { FormValue, useFormValue } from "../internal/form-value";
import { Board } from "./board";
import { isDay } from "../internal/days";
import { Field } from "./field";
import { Frame } from "./frame";
import { parseDay } from "./parse";
import { canStart, type Rules } from "./range";
import type { DatePickerProps } from "./types";
import { localToday, useToday } from "../internal/day-context";
import { useTongue } from "./use-context";
import { usePopover, useReset } from "./use-picker";

/** A day, typed into the field or picked from the calendar under it. */
export function DatePicker({ value, defaultValue = "", onValueChange, ...props }: DatePickerProps): ReactElement {
  const id = useDomId("anwyn-date");
  const tongue = useTongue(props.locale, props.weekStart, props.labels);
  const today = useToday();
  const { anchor, opener, ...pop } = usePopover();
  const [own, setOwn] = useState(defaultValue);
  const [problem, setProblem] = useState("");
  const given = value ?? own;
  const chosen = isDay(given) ? given : "";
  const { min, max, isUnavailable, name, required = false, disabled = false } = props;
  const rules: Rules = { min, max, isUnavailable, minNights: 0, maxNights: Infinity };
  const message = [props.error, problem].find(Boolean) ?? "";

  const put = (day: string): void => {
    setOwn(day);
    onValueChange?.(day);
  };
  const { ask, held } = useFormValue([chosen], ([day]) => {
    if (!day || (isDay(day) && canStart(day, rules))) put(day);
  });
  const change = (day: string): void => {
    setProblem("");
    if (day === chosen) return;
    ask([day]);
    put(day);
  };
  const type = (text: string): string => {
    if (!text.trim()) {
      change("");
      return "";
    }
    const day = parseDay(text, tongue.locale, { today: localToday(), min, max }, tongue.words);
    if (!day) return tongue.labels.invalid;
    if (!canStart(day, rules)) return tongue.labels.refused;
    change(day);
    return "";
  };
  useReset(anchor, () => {
    setOwn(defaultValue);
    setProblem("");
  });

  return (
    <Frame
      id={id}
      root={props}
      labels={tongue.labels}
      anchor={anchor}
      opener={opener}
      pop={pop}
      message={message}
      fields={
        <>
          <Field
            id={`${id}-input`}
            name={name}
            label={props.label}
            text={chosen && tongue.words.field(chosen)}
            value={chosen}
            required={required}
            disabled={disabled}
            invalid={message !== ""}
            describedBy={message ? `${id}-error` : undefined}
            onType={type}
            onProblem={setProblem}
            onOpen={pop.open}
            onShut={pop.shut}
            missing={tongue.labels.missing}
          />
          {name === undefined ? null : <FormValue {...held} name={name} disabled={disabled} />}
        </>
      }
      calendar={
        <Board
          root={{ className: "anwyn-date-calendar" }}
          tongue={tongue}
          rules={rules}
          chosen={{ from: chosen, to: "" }}
          isRange={false}
          steady
          today={today}
          defaultMonth={props.defaultMonth}
          noteOf={props.noteOf}
          onPick={(day) => {
            if (!canStart(day, rules)) return;
            change(day);
            pop.close(true);
          }}
        />
      }
    />
  );
}
