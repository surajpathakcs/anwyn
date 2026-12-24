import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface MaskedFieldLabels {
  /** What a required field says when it's empty. Default "Please fill in this field." */
  required: string;
  /** What it says when only part of it is filled in. Default "This isn't finished yet." */
  incomplete: string;
  /** Said to screen readers when a character, or a whole value, isn't taken. Default "x doesn't fit here". */
  refused: (text: string) => string;
}

/** What the mask has made of what was typed. */
export interface MaskedFieldAbout {
  /** The text as it stands in the field: "12-34-56". */
  shown: string;
  /** Whether every place in the mask is filled. */
  complete: boolean;
}

/**
 * Most of what an `<input>` takes. `className` and `style` go to the root `<div>`; `name` goes to a hidden field that
 * carries the value; `ref` and all other props go to the `<input>` that is typed in.
 */
export interface MaskedFieldProps extends Omit<
  ComponentPropsWithRef<"input">,
  "children" | "value" | "defaultValue" | "onChange" | "type" | "maxLength"
> {
  /** What the field is for. It lies in the field and steps aside when there is something to read there. */
  label: string;
  /**
   * The shape: 9 is a digit, a is a letter, * is either, and anything else is written for the visitor. A backslash
   * makes the next character stand for itself. Or a function that gives the mask for what's typed so far.
   */
  mask: string | ((plain: string) => string);
  /** What was typed, without anything the mask adds, if you keep track of it yourself. */
  value?: string;
  /** What to start with, and to go back to when the form is reset. Default none. */
  defaultValue?: string;
  /** Called with what was typed, when it changes. */
  onValueChange?: (plain: string, about: MaskedFieldAbout) => void;
  /**
   * Shows what's still to come, faintly, after what's typed. A string is drawn in place of the mask, character for
   * character: "MM/YY" for "99/99". Default true.
   */
  guide?: boolean | string;
  /**
   * Puts zeros before a short group when its separator is typed or pasted: "1/" becomes "01/" in "99/99". For dates and
   * times. Default false.
   */
  pad?: boolean;
  /**
   * Rewrites a value that arrives whole, pasted or filled in by the browser, before it meets the mask: "12/2027" as
   * "12/27". One that doesn't fit the mask is refused, never cut short.
   */
  read?: (text: string) => string;
  /** What the form is sent: only what was typed, or the text as it's shown. Default "plain". */
  submit?: "plain" | "shown";
  /** Which kind of field it is to the browser. Default "text". */
  type?: "text" | "tel" | "search";
  /** A few words beneath the field. An error takes their place. Say here what's wanted: the guide is only drawn. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** Your own words for what it says. */
  labels?: Partial<MaskedFieldLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
