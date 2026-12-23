import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface ComboboxOption {
  /** What `value` and the form hold. Unique among the options, and not empty. */
  value: string;
  /** What the row and the tag say, and what typing finds. */
  label: string;
  /** A quieter word at the end of the row, such as a room. */
  detail?: ReactNode;
  /** Before the label in the row: an svg or a small picture. */
  icon?: ReactNode;
  /** The heading it's listed under. */
  group?: string;
  /** Typing finds it by these too. They're never shown. */
  keywords?: string;
  /** Shown, but can't be chosen. Default false. */
  disabled?: boolean;
}

export interface ComboboxLabels {
  /** When nothing matches. Default "Nothing found". */
  empty: string;
  /** Said to screen readers after typing stops. Default "4 results". */
  results: (count: number) => string;
  /** The row that offers a new one. Default 'Add "text"'. */
  add: (text: string) => string;
  /** The name of a tag's cross. Default "Remove Map". */
  remove: (label: string) => string;
  /** The name of the cross that empties a `Combobox`. Default "Clear". */
  clear: string;
  /** The name of the button that opens the list. Default "Show choices". */
  open: string;
  /** The name of the list of tags. Default "Kit, chosen", from the field's label. */
  chosen: (label: string) => string;
  /** Said when something is taken out. Default "Map removed". */
  removed: (label: string) => string;
  /** Said when something is chosen. Default "Map added". */
  added: (label: string) => string;
  /** What the browser says when a required field is sent empty. Default "Please choose something." */
  required: string;
}

export interface ComboboxSharedProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue"
> {
  /** What can be chosen, in order. */
  options: readonly ComboboxOption[];
  /** Shown above the field, and its name. */
  label: string;
  /** Shown in the field while nothing is chosen or typed. */
  placeholder?: string;
  /** Called with the typed text when you do the searching. The options are then shown as given, unfiltered. */
  onSearch?: (text: string) => void;
  /** A quiet line under the field's edge, with the old rows dimmed. Default false. */
  loading?: boolean;
  /** Offers 'Add "text"' as the last row when no label equals the text, and is called with it. */
  onCreate?: (text: string) => void;
  /** The name in a form: one hidden input for each chosen value. */
  name?: string;
  /** The form can't be sent until something is chosen. Default false. */
  required?: boolean;
  /** Default false. */
  disabled?: boolean;
  /** An error, shown under the field. Sets `aria-invalid`. */
  message?: string;
  /** Your own words, for another language. */
  labels?: Partial<ComboboxLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface ComboboxProps extends ComboboxSharedProps {
  /** The chosen value, if you keep track of it yourself. An empty string is none. */
  value?: string;
  /** The value to start with, and to go back to when the form is reset. Default "", none. */
  defaultValue?: string;
  /** Called with the chosen value, or "" for none. */
  onValueChange?: (value: string) => void;
}

export interface MultiComboboxProps extends ComboboxSharedProps {
  /** The chosen values in the order of their tags, if you keep track of them yourself. */
  value?: readonly string[];
  /** The values to start with, and to go back to when the form is reset. Default none. */
  defaultValue?: readonly string[];
  /** Called with all the chosen values. */
  onValueChange?: (values: string[]) => void;
  /** The most that can be chosen. The other rows are then disabled. */
  max?: number;
}
