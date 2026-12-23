import type { ReactElement } from "react";
import { Track } from "./track";
import type { RangeSliderProps } from "./types";

/** Two thumbs for a lowest and a highest, with the spread of what there is drawn behind. */
export function RangeSlider({ onValueChange, onValueCommit, ...rest }: RangeSliderProps): ReactElement {
  return (
    <Track
      {...rest}
      range
      onChange={([low, high]) => onValueChange?.([low, high])}
      onCommit={([low, high]) => onValueCommit?.([low, high])}
    />
  );
}
