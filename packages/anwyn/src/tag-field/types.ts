import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface TagFieldLabels {
  /** The name of the list of tags. Default "Breakfast list, tags", from the field's label. */
  tags: (label: string) => string;
  /** The name of a tag's cross. Default "Remove moss". */
  remove: (tag: string) => string;
  /** Said when tags come in. Default "moss added", or "3 added". */
  added: (tags: readonly string[]) => string;
  /** Said when tags go. Default "moss removed", or "3 removed". */
  removed: (tags: readonly string[]) => string;
  /** Said when Backspace has marked a tag, and pressed again would remove it. Default "moss. Again to remove it." */
  marked: (tag: string) => string;
  /** Said when a tag is there already. Default "moss is already here". */
  twice: (tag: string) => string;
  /** The reason a tag isn't taken when there are `max` of them. Default "No more than 5." */
  full: (max: number) => string;
  /** What a required field says when it has no tags. Default "Please add at least one." */
  required: string;
  /** Describes the field to screen readers once there are tags. Default "The arrow keys go to the tags." */
  walk: string;
  /** Describes a tag to screen readers. Default "Enter changes it, Delete removes it." */
  change: string;
  /** Said after typing stops, when there are suggestions. Default "4 suggestions". */
  results: (count: number) => string;
}

/**
 * Most of what an `<input>` takes. `className` and `style` go to the root `<div>`; `name` and `form` go to a hidden
 * field that carries the tags; `ref` and all other props go to the `<input>` that is typed in.
 */
export interface TagFieldProps extends Omit<
  ComponentPropsWithRef<"input">,
  "children" | "type" | "value" | "defaultValue" | "onChange"
> {
  /** What the field is for. */
  label: string;
  /** The tags, if you keep track of them yourself. */
  value?: readonly string[];
  /** The tags to start with, and to go back to when the form is reset. Default none. */
  defaultValue?: readonly string[];
  /** Called with all the tags when one comes, goes or is changed. */
  onValueChange?: (value: string[]) => void;
  /** The most tags it takes. Default as many as you like. */
  max?: number;
  /**
   * What ends a tag: single characters, and names of keys. Tab does too, whenever there's text. Default [",", "Enter"].
   */
  separators?: readonly string[];
  /** Tidies a tag before it's taken, or says what's wrong with it. What's wrong stays in the field, to be put right. */
  check?: (tag: string) => string | { error: string };
  /** Takes the same tag twice. Without it, capitals aside, the one already there gives a nod instead. Default false. */
  duplicates?: boolean;
  /** Tags to offer in a list while typing. Others can still be typed. */
  suggestions?: readonly string[];
  /** The name in a form. Each tag is sent under it. */
  name?: string;
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** Your own words, any of them. */
  labels?: Partial<TagFieldLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
