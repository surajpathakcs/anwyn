import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/**
 * Everything an `<input>` takes. `className` and `style` go to the root `<div>`; `ref` and all other props go to the
 * `<input>` itself.
 */
export interface SwitchProps extends Omit<ComponentPropsWithRef<"input">, "children" | "type"> {
  /** What it turns on. */
  label: ReactNode;
  /** A few words beneath the label. */
  hint?: ReactNode;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface CheckboxProps extends SwitchProps {
  /** Shows a dash: some of what it stands for is ticked and some isn't. Default false. */
  indeterminate?: boolean;
}

export interface RadioCardOption {
  value: string;
  label: ReactNode;
  /** A few words beneath the label. */
  hint?: ReactNode;
  /** A last line at the foot of the card, such as a price or a time. */
  detail?: ReactNode;
  /** A small picture at the top, such as an svg. It is decoration, and hidden from screen readers. */
  icon?: ReactNode;
  disabled?: boolean;
}

export interface RadioCardsProps extends Omit<ComponentPropsWithRef<"fieldset">, "children" | "onChange"> {
  options: readonly RadioCardOption[];
  /** The question, shown above the cards. */
  label: ReactNode;
  /** The chosen value, if you keep track of it yourself. */
  value?: string;
  /** The value to start with. Default none. */
  defaultValue?: string;
  /** Called with the value when a card is chosen. */
  onValueChange?: (value: string) => void;
  /** The name the choice is sent under in a form. Made up if left out. */
  name?: string;
  /** How many cards in a row. By default as many as fit. */
  columns?: number;
  /** A choice must be made before the form is sent. */
  required?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
