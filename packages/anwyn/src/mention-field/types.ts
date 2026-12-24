import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface MentionOption {
  /** What the value holds beside the name. Unique in its list. */
  id: string;
  /** What's written in the text, and what typing finds. */
  name: string;
  /** A quieter word at the end of the row, such as a room. */
  detail?: string;
  /** Before the name in the row: a small picture. It's decoration, and hidden from screen readers. */
  picture?: ReactNode;
}

/** All there are, to be searched here; or your own search, whose signal says that nobody waits for it any more. */
export type MentionSource =
  readonly MentionOption[] | ((query: string, signal: AbortSignal) => Promise<readonly MentionOption[]>);

/** One name in the text. */
export interface Mention {
  /** What was typed to bring it: "@". */
  trigger: string;
  id: string;
  name: string;
}

export interface MentionFieldLabels {
  /** When there's nobody by that name. Default "Nothing found". */
  empty: string;
  /** While the first answer is on its way. Default "Looking…". */
  loading: string;
  /** When your search failed. Default "That didn't work.". */
  failed: string;
  /** The row that searches again after that. Default "Try again". */
  retry: string;
  /** Beneath the field, when a name was chosen that `maxLength` has no room for. Default "No room for Ana Reid.". */
  full: (name: string) => string;
  /** Said after typing stops. Default "4 results". */
  results: (count: number) => string;
  /** The name of the list, from the field's label. Default "Note to the kitchen, names". */
  list: (label: string) => string;
}

/**
 * Most of what a `<textarea>` takes. `className` and `style` go to the root `<div>`; `name` and `form` go to a hidden
 * field that carries the value; `ref` and all other props go to the `<textarea>`, which holds the text as it's read.
 */
export interface MentionFieldProps extends Omit<
  ComponentPropsWithRef<"textarea">,
  "children" | "value" | "defaultValue" | "onChange" | "rows"
> {
  /** What the field is for. */
  label: string;
  /** What brings a list, usually one character, and what's in that list. */
  triggers: Readonly<Record<string, MentionSource>>;
  /** The text, with each mention written as `@[Name](id)`, if you keep track of it yourself. */
  value?: string;
  /** The text to start with, and to go back to when the form is reset. Default "". */
  defaultValue?: string;
  /** Called with the text and all its mentions, in order, when it changes. */
  onValueChange?: (value: string, mentions: readonly Mention[]) => void;
  /** The fewest lines it stands at. Default 3. */
  minRows?: number;
  /** The most lines it grows to; after that it scrolls. Default 12. */
  maxRows?: number;
  /** A few words beneath the field. An error takes their place. */
  hint?: ReactNode;
  /** What is wrong, if anything. The field gives a small nudge when this appears or changes. */
  error?: string | null;
  /** Your own words, any of them. */
  labels?: Partial<MentionFieldLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
