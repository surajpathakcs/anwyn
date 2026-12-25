import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

export interface ConfirmOptions {
  /** The question. */
  title: string;
  /** What will happen, in a sentence. */
  text?: string;
  /** The button that says yes. Default "Confirm". Say what it does: "Delete". */
  action?: string;
  /** The button that says no. Default "Cancel". */
  cancel?: string;
  /** For what can't be undone. The button says so, and the focus starts on the safe answer. */
  danger?: boolean;
  /** A word to be typed before yes can be pressed. Capitals and extra spaces don't matter. */
  type?: string;
  /**
   * Run on yes. The question stays, busy, until it's done, and says why if it rejects. `confirm` resolves true once it
   * has resolved.
   */
  onConfirm?: () => Promise<unknown>;
}

export interface ConfirmLabels {
  action: string;
  cancel: string;
  /** Above the field, when there is a word to type. */
  type: (word: string) => string;
  /** Said when `onConfirm` rejects without words of its own. */
  failed: string;
  /** Said while `onConfirm` runs. */
  busy: string;
  /** Said when it has run for eight seconds, beside a button to leave. */
  slow: string;
  /** That button. */
  leave: string;
}

/** `className`, `ref` and all other props go to the `<dialog>`, which is there while something is being asked. */
export interface ConfirmerProps extends Omit<ComponentPropsWithRef<"dialog">, "children" | "open"> {
  /** The words it says when a question doesn't bring its own. */
  labels?: Partial<ConfirmLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
