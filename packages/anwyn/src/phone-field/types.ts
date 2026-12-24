import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface PhoneFieldLabels {
  /** Names the button that opens the list. The country's name and code follow it. Default "Country". */
  country: string;
  /** Names the search field above the list. Default "Name or code". */
  search: string;
  /** Said when the search finds nothing. Default "Nothing found". */
  empty: string;
  /** How many countries the search found, for screen readers. Default "3 countries". */
  results: (count: number) => string;
  /** What a required field says when it's empty. Default "Please fill in this field." */
  required: string;
  /** What it says of a number that is too short, or not one of that country's. Default "This number isn't complete." */
  incomplete: string;
  /** What it says of one that is too long. Default "This number is too long." */
  long: string;
  /** What it says of one from a country that isn't among `countries`. Default "Numbers from there can't be used here." */
  elsewhere: string;
  /** Said to screen readers when typing or pasting has changed the country. Default "Country: Norway +47". */
  changed: (country: string) => string;
  /** Said to screen readers when a character isn't taken. Default "x doesn't fit here". */
  refused: (character: string) => string;
}

/** What the digits say. */
export interface PhoneFieldAbout {
  /** Two letters, as in ISO 3166: "GB". "" while nobody can tell. */
  country: string;
  /** Whether it's as long as a number there is. Not whether anyone has it. */
  complete: boolean;
}

/**
 * Most of what an `<input>` takes. `className` and `style` go to the root `<div>`; `name` goes to a hidden field that
 * carries the whole number; `ref` and all other props go to the `<input>` that is typed in.
 */
export interface PhoneFieldProps extends Omit<
  ComponentPropsWithRef<"input">,
  "children" | "value" | "defaultValue" | "onChange" | "type" | "maxLength"
> {
  /** What the field is for. */
  label: string;
  /** The whole number, "+447400123456", if you keep track of it yourself. */
  value?: string;
  /** The number to start with, and to go back to when the form is reset. Default none. */
  defaultValue?: string;
  /** Called with the whole number when it or its country changes. */
  onValueChange?: (value: string, about: PhoneFieldAbout) => void;
  /** The country to start with, "GB". Default the one in your page's `lang`, else the visitor's own language's. */
  country?: string;
  /** The countries it takes. Default all of them. */
  countries?: readonly string[];
  /** Countries to put at the top of the list. Default none. */
  favourites?: readonly string[];
  /** The language of the countries' names. Default the page's `lang`. */
  locale?: string;
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** Your own words for what it says. */
  labels?: Partial<PhoneFieldLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
