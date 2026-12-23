import type { ReactElement } from "react";
import { Track } from "./track";
import type { SliderProps } from "./types";

/** A slider whose thumb travels to where you press, shows its number above, and is drawn to its marks. */
export function Slider({ value, defaultValue, onValueChange, onValueCommit, ...rest }: SliderProps): ReactElement {
  return (
    <Track
      {...rest}
      range={false}
      value={value === undefined ? undefined : [value]}
      defaultValue={defaultValue === undefined ? undefined : [defaultValue]}
      onChange={([v]) => onValueChange?.(v)}
      onCommit={([v]) => onValueCommit?.(v)}
    />
  );
}
