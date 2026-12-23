import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** What it says about the work behind it. A busy message stays until it's changed or closed. */
export type ToastStatus = "plain" | "busy" | "done" | "failed";

export interface ToastAction {
  /** The button's words, such as "Undo". */
  label: string;
  /** Called when it's pressed. The message closes. */
  onPress: () => void;
}

export interface ToastOptions {
  /** A quieter line under the message. */
  text?: ReactNode;
  /** One thing to do about it. */
  action?: ToastAction;
  /** Default "plain". */
  status?: ToastStatus;
  /** How long it stays, in ms. Waiting stops while the messages are pointed at. Default 5000. */
  time?: number;
  /** A message with the same id is changed in place instead of adding another. */
  id?: string;
}

/** What to say as a promise runs. The last two can be made from its result or its error. */
export interface ToastSteps<T> {
  busy: ReactNode;
  done: ReactNode | ((result: T) => ReactNode);
  failed: ReactNode | ((error: unknown) => ReactNode);
}

/** Which edge of the window the messages keep to. */
export type ToasterPlace = "bottom" | "bottom-right" | "top" | "top-right";

export interface ToasterProps extends Omit<ComponentPropsWithRef<"section">, "children"> {
  /** Where the messages show. On narrow screens they're centred on that edge. Default "bottom-right". */
  place?: ToasterPlace;
  /** The list's name for screen readers. Default "Messages". */
  label?: string;
  /** The close button's name for screen readers. Default "Close". */
  closeLabel?: string;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
