import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface InputLabels {
  /** Names the button that shows the password. */
  show: string;
  /** Names the button that hides it again. */
  hide: string;
}

/**
 * Everything an `<input>` takes. `className` and `style` go to the root `<div>`; `ref` and all other props go to the
 * `<input>` itself.
 */
export interface InputProps extends Omit<ComponentPropsWithRef<"input">, "children"> {
  /** What the field is for. It lies in the field and steps aside when there is something to read there. */
  label: string;
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** Draws a tick at the end of the field. An error hides it. Default false. */
  valid?: boolean;
  /** A small picture at the start, such as an svg. It is decoration, and hidden from screen readers. */
  icon?: ReactNode;
  /** Names for the button in a password field. Default "Show password" and "Hide password". */
  labels?: InputLabels;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** `className` and `style` go to the root `<div>`; `ref` and all other props go to the one real `<input>`. */
export interface CodeInputProps extends Omit<
  ComponentPropsWithRef<"input">,
  "children" | "value" | "defaultValue" | "type" | "maxLength"
> {
  /** What the code is, in words above the cells. */
  label: string;
  /** How many digits it has, 1 to 12. Default 6. */
  length?: number;
  /** The digits so far, if you keep track of them yourself. */
  value?: string;
  /** The digits to start with. Default none. */
  defaultValue?: string;
  /** Called with the digits when they change. */
  onValueChange?: (value: string) => void;
  /** Called with the whole code when its last digit is in. */
  onComplete?: (value: string) => void;
  /** What is wrong, if anything. The cells give a small nudge when this appears or changes. */
  error?: string | null;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
