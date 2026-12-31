import type { ComponentPropsWithRef, ReactNode } from "react";

/** One message in a Chat. */
export interface ChatMessage {
  /** Stays the same while the message grows. */
  id: string;
  /** "me" is the reader, "them" is who answers. */
  from: "me" | "them";
  /** A string with the status "streaming" arrives word by word. */
  content: ReactNode;
  /** Waiting shows three dots. Leave out once the message is finished. */
  status?: "waiting" | "streaming" | "failed";
}

/** The words Chat says itself. */
export interface ChatLabels {
  me?: string;
  them?: string;
  waiting?: string;
  failed?: string;
  retry?: string;
  toEnd?: string;
}

/** Props of Chat. */
export interface ChatProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The messages, oldest first. */
  messages: readonly ChatMessage[];
  /** Gives failed messages a button to try again. */
  onRetry?: (id: string) => void;
  /** Shown while there are no messages. */
  empty?: ReactNode;
  /** The conversation's name for screen readers. */
  label: string;
  /** The words Chat says itself, in your language. */
  labels?: ChatLabels;
  /** Which palette it uses. Default "auto". */
  theme?: "auto" | "light" | "dark";
}

/** Props of Composer. */
export interface ComposerProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue"> {
  /** The text, if you keep track of it yourself. */
  value?: string;
  /** The text to start with. Default "". */
  defaultValue?: string;
  /** Called as the text changes. */
  onValueChange?: (value: string) => void;
  /** Called with the trimmed text. The field then empties. */
  onSend: (text: string) => void;
  /** While true the send button stops instead, and Enter does not send. Default false. */
  busy?: boolean;
  /** Called by the stop button. */
  onStop?: () => void;
  /** Words in the empty field. */
  placeholder?: string;
  /** The field's name for screen readers. */
  label: string;
  /** Your own buttons, beside the send button. */
  actions?: ReactNode;
  /** Lines it grows to before it scrolls. Default 8. */
  maxRows?: number;
  /** Ready-made messages, sent when pressed. */
  suggestions?: readonly string[];
  /** The send button's name. Default "Send". */
  sendLabel?: string;
  /** The stop button's name. Default "Stop". */
  stopLabel?: string;
  /** Which palette it uses. Default "auto". */
  theme?: "auto" | "light" | "dark";
}
