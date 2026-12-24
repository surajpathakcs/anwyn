import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface ToggleGroupOption {
  value: string;
  /** Words, an svg, or both. */
  label: ReactNode;
  /** What screen readers call it. Needed when the label is only an icon. */
  name?: string;
  disabled?: boolean;
}

interface Shared extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue" | "onChange"> {
  /** What is being chosen. It isn't shown: it names the group for screen readers. */
  label: string;
  /** The options, in order. */
  options: readonly ToggleGroupOption[];
  /** Default "medium". */
  size?: "small" | "medium";
  /** Takes all the width there is, shared equally. Default false. */
  fill?: boolean;
  /** The name it is sent under in a form. */
  name?: string;
  /** Something must be chosen before the form is sent. Default false. */
  required?: boolean;
  /** Default false. */
  disabled?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface OneProps extends Shared {
  /** Lets several be on at once. Default false. */
  many?: false;
  /** The chosen value, if you keep track of it yourself. "" is none. */
  value?: string;
  /** The value to start with. Default none. */
  defaultValue?: string;
  /** Called with the value when another is chosen. */
  onValueChange?: (value: string) => void;
}

export interface ManyProps extends Shared {
  /** Lets several be on at once. Default false. */
  many: true;
  /** The values that are on, if you keep track of them yourself. */
  value?: readonly string[];
  /** The values that are on to start with. Default none. */
  defaultValue?: readonly string[];
  /** Called with every value that is on, in the order of the options, when one is pressed. */
  onValueChange?: (value: string[]) => void;
}

/** `className`, `style`, `ref` and all other props go to the root `<div>`. */
export type ToggleGroupProps = OneProps | ManyProps;

/** Everything a `<button>` takes. */
export interface ToggleProps extends ComponentPropsWithRef<"button"> {
  /** Whether it is on, if you keep track of it yourself. */
  pressed?: boolean;
  /** Whether it is on to start with. Default false. */
  defaultPressed?: boolean;
  /** Called when it is pressed, with what it is now. */
  onPressedChange?: (pressed: boolean) => void;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
