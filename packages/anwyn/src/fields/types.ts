import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface FieldProps {
  /** What the field is for. */
  label: string;
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface TextAreaLabels {
  /** The words for how many characters can still be typed. Default "12 left". */
  left: (n: number) => string;
}

/**
 * Everything a `<textarea>` takes. `className` and `style` go to the root `<div>`; `ref` and all other props go to
 * the `<textarea>`.
 */
export interface TextAreaProps extends FieldProps, Omit<ComponentPropsWithRef<"textarea">, "children"> {
  /** The fewest lines it stands at. Default 3. */
  minRows?: number;
  /** The most lines it grows to; after that it scrolls. Default 12. */
  maxRows?: number;
  /** With `maxLength`, shows how much room is left once under a fifth remains. Default false. */
  count?: boolean;
  /** The words of the count. Default "12 left". */
  labels?: TextAreaLabels;
}

export interface NumberFieldLabels {
  /** Names the minus button. Default "Less". */
  less: string;
  /** Names the plus button. Default "More". */
  more: string;
  /** What the browser says when a required field is sent empty. Default "Please fill in this field." */
  required?: string;
}

/**
 * Most of what an `<input>` takes. `className` and `style` go to the root `<div>`; `name` and `form` also go to a
 * hidden input that carries the plain number; `ref` and all other props go to the text `<input>`.
 */
export interface NumberFieldProps
  extends
    FieldProps,
    Omit<
      ComponentPropsWithRef<"input">,
      "children" | "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step" | "prefix"
    > {
  /** The number, if you keep track of it yourself. null is an empty field. */
  value?: number | null;
  /** The number to start with, and to go back to when the form is reset. Default null. */
  defaultValue?: number | null;
  /** Called with the number when it changes: by a button, a key, a drag, or when typing is finished. */
  onValueChange?: (value: number | null) => void;
  /** The smallest number it holds. Default none. */
  min?: number;
  /** The largest number it holds. Default none. */
  max?: number;
  /** How much one step is. Default 1. */
  step?: number;
  /** How the number is written, as for `Intl.NumberFormat`. */
  format?: Intl.NumberFormatOptions;
  /** Whose way of writing numbers. Default the page's `lang`, else "en-GB". */
  locale?: string;
  /** Names for the two buttons, and the message for an empty required field. */
  labels?: NumberFieldLabels;
}
