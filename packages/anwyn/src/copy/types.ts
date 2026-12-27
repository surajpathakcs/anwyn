import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface CopyLabels {
  /** Names the button when it has no words of its own. */
  copy: string;
  /** Said, and shown in place of the button's words, once it's on the clipboard. */
  copied: string;
  /** Said above the text, selected, when the browser wouldn't copy it. */
  failed: string;
  /** Said when `value` threw, rejected or took longer than ten seconds. */
  missing: string;
}

/** `className`, `style`, `ref` and all other props go to the root `<span>`. */
export interface CopyProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** What to copy, or how to get it, asked for when the button is pressed. */
  value: string | (() => string | Promise<string>);
  /** The button's words. Without them it is the picture alone. */
  children?: ReactNode;
  /** Shows the value beside the button, the middle cut if there isn't room. Only for a value that is a string. */
  showValue?: boolean;
  /** The words it says. Give the ones you want to change. */
  labels?: Partial<CopyLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
