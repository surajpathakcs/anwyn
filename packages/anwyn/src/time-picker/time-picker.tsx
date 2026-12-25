import { useMemo, useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FieldMessage } from "../internal/field-message";
import { FormValue } from "../internal/form-value";
import { useMediaQuery } from "../internal/media";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { useClock } from "./clock";
import { Field } from "./field";
import { List } from "./list";
import { Popover } from "./popover";
import { timeOf, timesOf } from "./time";
import type { TimeLabels, TimePickerProps } from "./types";
import { useTime } from "./use-time";
import { Wheels } from "./wheels";

const LABELS: TimeLabels = {
  open: "Choose time",
  close: "Close",
  done: "Done",
  hours: "Hour",
  minutes: "Minutes",
  period: "Morning or afternoon",
  invalid: "That doesn't read as a time",
  missing: "Please choose a time",
  outside: (min, max) =>
    min && max
      ? `Choose a time from ${min} to ${max}`
      : min
        ? `Choose ${min} or later`
        : `Choose ${max ?? ""} or earlier`,
};

/** A phone, held either way. */
const SHEET = "(max-width: 30em), (pointer: coarse) and (max-height: 30em)";

/** The props that don't go to the root as they are. */
const OURS = [
  "label",
  "value",
  "defaultValue",
  "onValueChange",
  "min",
  "max",
  "step",
  "hour12",
  "locale",
  "name",
  "required",
  "disabled",
  "hint",
  "error",
  "labels",
  "theme",
  "id",
  "className",
  "ref",
] as const;

/** A time of day, typed any way, or picked from a list, or on a phone turned on two wheels. */
export function TimePicker(props: TimePickerProps): ReactElement {
  const { label, name, required = false, disabled = false, hint, error, locale, hour12, step = 5 } = props;
  const { theme = "auto", className, ref, id: ownId, labels: ownLabels } = props;
  const rest: Partial<TimePickerProps> = { ...props };
  for (const key of OURS) Reflect.deleteProperty(rest, key);

  const madeId = useDomId("anwyn-time");
  const id = ownId ?? madeId;
  const labels = { ...LABELS, ...ownLabels };
  const clock = useClock(locale, hour12);
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(ref, root);
  const anchor = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const time = useTime(props, clock, labels, input);
  const sheet = useMediaQuery(SHEET);
  const [phase, setPhase] = useState<"closed" | "open" | "leaving">("closed");
  const [now, setNow] = useState(0);
  const times = useMemo(() => timesOf(step, time.min, time.max), [step, time.min, time.max]);
  const message = [error, time.problem].find(Boolean) ?? "";

  const open = (): void => {
    const at = new Date();
    setNow(at.getHours() * 60 + at.getMinutes());
    setPhase("open");
  };
  const close = (refocus: boolean): void => {
    if (refocus) opener.current?.focus({ preventScroll: true });
    setPhase((now) => (now === "closed" ? now : "leaving"));
  };
  const pick = (minutes: number): void => {
    time.change(timeOf(minutes));
    close(true);
  };

  // Turned off while it was open: the focus can't go to the button, so the piece itself keeps it.
  useIsoLayoutEffect(() => {
    if (!disabled || phase === "closed") return;
    const el = root.current;
    if (el?.contains(document.activeElement)) {
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
    }
    setPhase("closed");
  }, [disabled, phase]);

  const dialogName = `${labels.open}: ${label}`;
  return (
    <div {...rest} ref={merged} className={cx("anwyn-time", className)} data-anwyn-theme={theme}>
      <div
        ref={anchor}
        className="anwyn-time-field"
        data-anwyn-invalid={message ? "" : undefined}
        data-anwyn-disabled={disabled ? "" : undefined}
      >
        <Field
          id={`${id}-input`}
          input={input}
          name={name}
          label={label}
          text={time.text}
          required={required}
          disabled={disabled}
          invalid={message !== ""}
          describedBy={message ? `${id}-error` : hint ? `${id}-hint` : undefined}
          fault={time.fault}
          onType={time.type}
          onCommit={time.commit}
          onOpen={open}
          onInvalid={time.setProblem}
        />
        <button
          ref={opener}
          type="button"
          className="anwyn-time-open"
          aria-label={dialogName}
          aria-haspopup="dialog"
          aria-expanded={phase === "open"}
          aria-controls={phase === "closed" ? undefined : `${id}-pop`}
          disabled={disabled}
          onClick={() => (phase === "open" ? close(true) : open())}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="7" />
            <path d="M10 6v4l2.750 1.75" />
          </svg>
        </button>
        {name === undefined ? null : <FormValue {...time.held} name={name} disabled={disabled} />}
      </div>
      <FieldMessage prefix="anwyn-time" id={id} hint={hint} error={message || null} />
      {phase === "closed" ? null : (
        <Popover
          id={`${id}-pop`}
          label={dialogName}
          sheet={sheet}
          closeLabel={labels.close}
          anchor={anchor}
          opener={opener}
          leaving={phase === "leaving"}
          onClose={close}
          onGone={() => setPhase("closed")}
        >
          {sheet ? (
            <Wheels
              id={`${id}-wheel`}
              times={times}
              clock={clock}
              labels={labels}
              start={time.minutes ?? now}
              held={time.minutes !== null}
              onPick={pick}
              onKeep={() => close(true)}
            />
          ) : (
            <List
              label={label}
              times={times}
              write={clock.write}
              chosen={time.minutes}
              start={time.minutes ?? now}
              onPick={pick}
            />
          )}
        </Popover>
      )}
    </div>
  );
}
