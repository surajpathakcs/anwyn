import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** How a colour is written. */
export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch";

/** A ready colour, and what it's called. */
export interface ColorSwatch {
  color: string;
  label: string;
}

/** Every word in the picker. */
export interface ColorPickerLabels {
  saturation: string;
  brightness: string;
  /** Read for a place in the square. Both are 0 to 100. */
  place: (saturation: number, brightness: number, name: string) => string;
  hue: string;
  /** Read for a place on the hue rail, in degrees. */
  hueValue: (degrees: number, name: string) => string;
  opacity: string;
  swatches: string;
  /** Names the button that takes a colour from the screen. */
  eyedropper: string;
  /** Names a colour that isn't one of the swatches: OKLCH lightness 0 to 1, chroma, and hue in degrees. */
  name: (colour: { l: number; c: number; h: number }) => string;
  /** What the contrast is good for: any words, large words only, or none. */
  grade: Record<"AAA" | "AA" | "large" | "low", string>;
  /** Said, and shown by the form, when what was typed can't be read. */
  unread: string;
  /** Names the field's button, with the field's label. */
  open: (label: string) => string;
  /** Shown by the form when it's empty and may not be. */
  required: string;
}

/** All props of a `<div>` go to the root. */
export interface ColorPickerProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange" | "defaultValue"> {
  /** The colour, if you keep track of it yourself: hex, rgb, hsl or oklch. */
  value?: string;
  /** The colour to start with. Default "#a8452f". */
  defaultValue?: string;
  /** Called with the colour whenever it changes, also while it's being dragged or typed. */
  onValueChange?: (value: string) => void;
  /** Called with the colour once it's let go, or once the typing is done. */
  onValueCommitted?: (value: string) => void;
  /** Adds a rail for opacity. Without it, every colour is solid. Default false. */
  alpha?: boolean;
  /** Ready colours, chosen with one press. */
  swatches?: readonly (string | ColorSwatch)[];
  /** How the colour you get back is written. Any can be typed. Default "hex". */
  format?: ColorFormat;
  /** The colour of words that lie on this one. Shows their contrast, by WCAG 2. */
  against?: string;
  /** The field's name in a form. Without it, no form knows about the picker. */
  name?: string;
  /** Default false. */
  disabled?: boolean;
  /** What the colour is for, such as "Colour of the door". */
  label: string;
  /** Words to use instead of the English ones. */
  labels?: Partial<ColorPickerLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** A field that can also be empty: its value is then "". */
export interface ColorFieldProps extends ColorPickerProps {
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** The form can't be sent while the field is empty. Default false. */
  required?: boolean;
}
