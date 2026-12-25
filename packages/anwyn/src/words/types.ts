import type { HTMLAttributes, Ref } from "react";
import type { Theme } from "../internal/media";

/** Elements Words can render as. */
export type WordsTag = "span" | "strong" | "em" | "b" | "i" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div";

/** What changes the word. */
export type WordsEffect = "type" | "flip" | "ink" | "sand" | "mark" | "scramble";

/** Where the marker goes, with effect="mark". */
export type WordsMark = "under" | "around" | "over";

/** The names of the button that comes with the keyboard's focus. */
export interface WordsLabels {
  /** While the words change. Default "Pause". */
  pause?: string;
  /** While they stand still. Default "Play". */
  play?: string;
}

export interface WordsProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /**
   * One word, or several shown one after another. A few words together ("the dog") count as one. Give it another
   * string and it changes to that.
   */
  children: string | readonly string[];
  /**
   * "flip": a station board. "ink": bleeds into paper and dries. "sand": blown away, and settles as the next.
   * "type": selected and typed over, at a person's pace. "mark": a marker drawn under or around it. "scramble": each
   * letter turns on a wheel, like a combination lock, until it's found. Default "flip".
   */
  effect?: WordsEffect;
  /** How long each word rests, in seconds. Default 2.6. */
  every?: number;
  /**
   * "view": begins once it can be seen. "mount": begins at once. "hover": one step each time the pointer or the focus
   * comes to it, or to the link or button it's in; a single word plays its change again. Default "view".
   */
  when?: "view" | "mount" | "hover";
  /**
   * Begin again after the last word. True goes through them three times and stays at the last; a number, that many
   * times; Infinity never stops by itself. Default false: once.
   */
  loop?: boolean | number;
  /** With effect="mark": where the marker goes. Default "under". */
  mark?: WordsMark;
  /** Which element to render. Default "span". */
  as?: WordsTag;
  /** What a screen reader says in place of the words. Default: all of them once, with commas. */
  label?: string;
  /** What the button to pause them is called. */
  labels?: WordsLabels;
  /** "light", "dark", or "auto" to follow the site, then the system. Default "auto". */
  theme?: Theme;
  /** Ref to the rendered element. */
  ref?: Ref<HTMLElement>;
}
