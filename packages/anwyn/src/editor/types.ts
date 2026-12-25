import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export type EditorMark =
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "code"
  | "link"
  | "heading"
  | "bullets"
  | "numbers"
  | "quote"
  | "codeblock";

export interface EditorLabels {
  /** The name of the row of tools, from the field's label. Default "Letter to our guests, tools". */
  tools: (label: string) => string;
  /** The tools themselves. Default "Bold", "Italic", "Underline", "Strikethrough" and "Code". */
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  code: string;
  /** Default "Heading" and "Small heading". */
  heading: string;
  subheading: string;
  /** Default "Bulleted list" and "Numbered list". */
  bullets: string;
  numbers: string;
  /** Default "Quote" and "Code block". */
  quote: string;
  codeblock: string;
  /** Default "Undo" and "Redo". */
  undo: string;
  redo: string;
  /** The tool, and the name of what it opens. Default "Link". */
  link: string;
  /** The field for its address. Default "Address". */
  address: string;
  /** Default "Save", "Edit" and "Remove link". */
  save: string;
  edit: string;
  unlink: string;
  /** Beneath the address, when it can't be one. Default "That isn't an address.". */
  wrong: string;
  /** Beneath the text, when a form is sent without it and it's `required`. Default "Please write something.". */
  required: string;
  /** Beneath the text, when `maxLength` had no room for all of a paste. Default "There was no room for all of it.". */
  full: string;
}

/** `className`, `style`, `ref` and all other props go to the root `<div>`. */
export interface EditorProps extends Omit<ComponentPropsWithRef<"div">, "onChange" | "defaultValue" | "children"> {
  /** What the field is for. */
  label: string;
  /** The text as HTML, if you keep track of it yourself. */
  value?: string;
  /** The text to start with, and to go back to when the form is reset. Default "". */
  defaultValue?: string;
  /** Called with the text as HTML when it changes. "" when there's nothing to read in it. */
  onValueChange?: (html: string) => void;
  /** What the text may have. Anything else in what's given or pasted becomes plain text. Default all. */
  allow?: readonly EditorMark[];
  /** Shown while it's empty. */
  placeholder?: string;
  /** Where the tools are: in a row above the text, or over what's selected. On a phone both are above the keyboard. Default "top". */
  tools?: "top" | "bubble" | "none";
  /** In a form: the HTML is sent under it. */
  name?: string;
  /** In a form: it can't be sent while this is empty. */
  required?: boolean;
  disabled?: boolean;
  /** It can be read, selected and copied, and its links followed. */
  readOnly?: boolean;
  /** The most letters it takes, counted as they're read and not as HTML. */
  maxLength?: number;
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** Your own words, any of them. */
  labels?: Partial<EditorLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
