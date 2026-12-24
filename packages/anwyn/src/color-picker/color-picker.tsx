import type { ReactElement } from "react";
import { cx } from "../internal/cx";
import { FormValue } from "../internal/form-value";
import { Board } from "./board";
import { defaultLabels } from "./labels";
import { paint } from "./paint";
import { Typed } from "./typed";
import type { ColorPickerProps } from "./types";
import { useColour } from "./use-colour";

/** A colour under your finger, with its name, and whether words can be read on it. */
export function ColorPicker({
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
  theme = "auto",
  className,
  style,
  ...rest
}: ColorPickerProps): ReactElement {
  const words = { ...defaultLabels, ...labels };
  const state = useColour({ value, defaultValue, onValueChange, onValueCommitted, alpha, format, clears: false });

  return (
    <div
      role="group"
      aria-label={label}
      {...rest}
      className={cx("anwyn-color", className)}
      style={{ ...paint(state, against), ...style }}
      data-anwyn-theme={theme}
      data-anwyn-disabled={disabled ? "" : undefined}
    >
      <Board state={state} labels={words} alpha={alpha} disabled={disabled} swatches={swatches} against={against}>
        <Typed
          className="anwyn-color-typed"
          aria-label={label}
          data-anwyn-field={name}
          state={state}
          labels={words}
          disabled={disabled}
        />
      </Board>
      {name === undefined ? null : <FormValue {...state.held} name={name} disabled={disabled} />}
    </div>
  );
}
