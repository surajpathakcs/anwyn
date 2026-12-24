import { useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FormValue } from "../internal/form-value";
import { useNudge } from "../internal/use-nudge";
import { Beside } from "./beside";
import { Board, Contrast } from "./board";
import { defaultLabels } from "./labels";
import { Message } from "./message";
import { paint } from "./paint";
import { Typed } from "./typed";
import type { ColorFieldProps } from "./types";
import { useColour } from "./use-colour";

/** A field with a swatch and the value typed, that opens the picker beside it. */
export function ColorField({
  value,
  defaultValue,
  onValueChange,
  onValueCommitted,
  alpha = false,
  swatches,
  format = "hex",
  against,
  name,
  disabled = false,
  label,
  labels,
  hint,
  error,
  required = false,
  theme = "auto",
  className,
  style,
  "aria-describedby": describedBy,
  ...rest
}: ColorFieldProps): ReactElement {
  const id = useDomId("anwyn-color");
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const words = { ...defaultLabels, ...labels };
  const state = useColour({ value, defaultValue, onValueChange, onValueCommitted, alpha, format, clears: true });
  const [phase, setPhase] = useState<"closed" | "open" | "leaving">("closed");
  const close = (): void => setPhase((now) => (now === "open" ? "leaving" : now));
  useNudge(box, error);

  return (
    <div
      {...rest}
      className={cx("anwyn-color", "anwyn-color-field", className)}
      style={{ ...paint(state, against), ...style }}
      data-anwyn-theme={theme}
      data-anwyn-disabled={disabled ? "" : undefined}
    >
      <div ref={box} className="anwyn-color-box" data-anwyn-invalid={error ? "" : undefined}>
        <button
          ref={opener}
          type="button"
          className="anwyn-color-open"
          aria-label={words.open(label)}
          aria-haspopup="dialog"
          aria-expanded={phase === "open"}
          aria-controls={phase === "open" ? `${id}-pop` : undefined}
          disabled={disabled}
          onClick={() => {
            if (phase === "open") close();
            else setPhase("open");
          }}
        >
          <span className="anwyn-color-chip" data-anwyn-none={state.text === "" ? "" : undefined} />
        </button>
        <div className="anwyn-color-middle">
          <label htmlFor={id}>{label}</label>
          <Typed
            id={id}
            data-anwyn-field={name}
            aria-invalid={error ? true : undefined}
            aria-required={required || undefined}
            aria-describedby={cx(describedBy, error ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
            state={state}
            labels={words}
            empties={{ needed: required ? words.required : "" }}
            disabled={disabled}
          />
        </div>
        <Contrast state={state} against={against} labels={words} />
      </div>
      {phase === "closed" ? null : (
        <Beside
          id={`${id}-pop`}
          label={label}
          field={box}
          opener={opener}
          leaving={phase === "leaving"}
          onClose={close}
          onGone={() => setPhase("closed")}
        >
          <Board state={state} labels={words} alpha={alpha} disabled={disabled} swatches={swatches} against={against} />
        </Beside>
      )}
      {name === undefined ? null : <FormValue {...state.held} name={name} disabled={disabled} />}
      <Message id={id} hint={hint} error={error} />
    </div>
  );
}
