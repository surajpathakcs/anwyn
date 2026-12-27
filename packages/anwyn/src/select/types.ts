import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface SelectOption {
  /** What `value` and the form hold. Unique among the options, and not empty. */
  value: string;
  /** What the row says, and what typing finds. */
  label: string;
  /** A quieter word at the end of the row, such as a price. */
  detail?: ReactNode;
  /** Before the label: an svg or a small picture. */
  icon?: ReactNode;
  /** The heading it's listed under. Neighbours with the same group share one. */
  group?: string;
  /** Shown, but can't be chosen. Default false. */
  disabled?: boolean;
}

export interface SelectProps extends Omit<
  ComponentPropsWithRef<"button">,
  "children" | "defaultValue" | "role" | "type" | "value"
> {
  options: readonly SelectOption[];
  /** Its name, such as "Room". Screen readers always say it; `showLabel` puts it on the page. */
  label: string;
  /** Show the label above it, as the other fields in a form do. Default false. */
  showLabel?: boolean;
  /** The chosen option's value, if you keep track of it yourself. An empty string is none. */
  value?: string;
  /** The option to start with. Default: none, and the placeholder is shown. */
  defaultValue?: string;
  /** Called with an option's value when it's chosen. */
  onValueChange?: (value: string) => void;
  /** Shown while nothing is chosen. Default "Choose". */
  placeholder?: string;
  /** The field's name in a form. Without it, no form knows about the select. */
  name?: string;
  /** The form can't be sent until something is chosen. Needs `name`. Default false. */
  required?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
