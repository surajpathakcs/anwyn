import { useRef, type KeyboardEvent, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FormValue } from "../internal/form-value";
import { useKeypad } from "../internal/keypad";
import { useMergedRefs } from "../internal/ref";
import { useNudge } from "../internal/use-nudge";
import { numberLabels } from "./labels";
import { Message } from "./message";
import { point } from "./point";
import { Stepper } from "./stepper";
import type { NumberFieldProps } from "./types";
import { useNumber } from "./use-number";
import { useRepeat } from "./use-repeat";
import { useScrub } from "./use-scrub";

/** A number with a minus and a plus, which can also be typed, or dragged like a dial. */
export function NumberField(props: NumberFieldProps): ReactElement {
  /* eslint-disable @typescript-eslint/no-unused-vars -- taken out so they never reach the input */
  const {
    label,
    hint,
    error,
    theme = "auto",
    labels = numberLabels,
    value: _value,
    defaultValue: _defaultValue,
    onValueChange: _onValueChange,
    format: _format,
    locale: _locale,
    step: _step,
    min,
    max,
    name,
    required,
    id: ownId,
    className,
    style,
    ref,
    onKeyDown,
    onBlur,
    "aria-describedby": describedBy,
    ...rest
  } = props;
  /* eslint-enable @typescript-eslint/no-unused-vars -- the rest is used */
  const madeId = useDomId("anwyn-field");
  const id = ownId ?? madeId;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const setInput = useMergedRefs(ref, input);
  const needed = required === true ? (labels.required ?? numberLabels.required) : "";
  const number = useNumber(input, ghost, props, needed);
  const keypad = useKeypad(min);
  const repeat = useRepeat();
  const scrub = useScrub(input, (count) => number.move(count, false));
  useNudge(box, error);

  const off = (rest.disabled ?? false) || (rest.readOnly ?? false);
  const atEnd = (limit: number | undefined): boolean => limit !== undefined && number.value === limit;

  const onKeys = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      number.commit();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const ten = event.shiftKey ? 10 : 1;
    const steps = { ArrowUp: ten, ArrowDown: -ten, PageUp: 10, PageDown: -10 }[event.key];
    const end = { Home: min, End: max }[event.key];
    if (steps === undefined && (end === undefined || event.shiftKey)) return;
    event.preventDefault();
    if (steps !== undefined) number.move(steps, true);
    else if (end !== undefined) number.go(end);
  };

  return (
    <div className={cx("anwyn-field", className)} style={style} data-anwyn-theme={theme}>
      <div
        ref={box}
        className="anwyn-field-box anwyn-field-number"
        data-anwyn-invalid={error ? "" : undefined}
        data-anwyn-off={rest.disabled ? "" : undefined}
        onPointerDown={point}
      >
        <Stepper
          way={-1}
          label={labels.less}
          controls={id}
          off={off || atEnd(min)}
          onPress={() => repeat(() => number.move(-1, true))}
          onActivate={() => number.move(-1, true)}
        />
        <div className="anwyn-field-middle">
          <label
            htmlFor={id}
            onPointerDown={scrub.onPointerDown}
            onClick={(event) => {
              if (scrub.dragged()) event.preventDefault();
            }}
          >
            {label}
          </label>
          <div className="anwyn-field-value">
            <input
              aria-invalid={error ? true : undefined}
              autoComplete="off"
              {...rest}
              ref={setInput}
              id={id}
              data-anwyn-field={name}
              type="text"
              role="spinbutton"
              inputMode={keypad}
              value={number.text}
              aria-valuenow={number.value ?? undefined}
              aria-valuetext={number.value === null ? undefined : number.formatted}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-required={required === true ? true : undefined}
              aria-describedby={cx(describedBy, error ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
              onChange={(event) => number.type(event.currentTarget)}
              onPointerDown={both(rest.onPointerDown, scrub.onPointerDown)}
              onKeyDown={both(onKeyDown, onKeys)}
              onBlur={both(onBlur, number.commit)}
            />
            <span ref={ghost} className="anwyn-field-ghost" aria-hidden="true" />
          </div>
        </div>
        <Stepper
          way={1}
          label={labels.more}
          controls={id}
          off={off || atEnd(max)}
          onPress={() => repeat(() => number.move(1, true))}
          onActivate={() => number.move(1, true)}
        />
        <span className="anwyn-field-ring" aria-hidden="true" />
      </div>
      {name ? (
        <FormValue
          {...number.held}
          name={name}
          form={rest.form}
          disabled={rest.disabled}
          autoComplete={rest.autoComplete}
        />
      ) : null}
      <div className="anwyn-field-below">
        <Message id={id} hint={hint} error={error} />
      </div>
    </div>
  );
}
