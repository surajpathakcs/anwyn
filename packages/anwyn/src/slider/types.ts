import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export type SliderMark = number | { value: number; label?: ReactNode };

interface SharedProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue" | "onChange"> {
  /** The slider's name, shown above it and read out. */
  label: string;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Default 1. */
  step?: number;
  /** How a value is written, such as `(v) => "£" + v`. */
  format?: (value: number) => string;
  /** Values worth stopping at: ticked on the track, and a dragged thumb is drawn to them. */
  marks?: readonly SliderMark[];
  /** The name its value is sent under in a form. */
  name?: string;
  disabled?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface SliderProps extends SharedProps {
  value?: number;
  /** Default: `min`. */
  defaultValue?: number;
  /** Called as it moves. */
  onValueChange?: (value: number) => void;
  /** Called once it's let go. */
  onValueCommit?: (value: number) => void;
}

export interface RangeSliderProps extends SharedProps {
  value?: readonly [number, number];
  /** Default: `[min, max]`. */
  defaultValue?: readonly [number, number];
  onValueChange?: (value: [number, number]) => void;
  onValueCommit?: (value: [number, number]) => void;
  /** The least distance between the two. Default 0. */
  minGap?: number;
  /** Counts spread evenly from `min` to `max`, drawn behind. Those inside the range are at full ink. */
  histogram?: readonly number[];
}
