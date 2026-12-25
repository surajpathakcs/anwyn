import type { Allowed } from "./allow";
import type { State } from "./model";

/** What the parts around the text go by. */
export interface Look extends State {
  html: string;
  can: { back: boolean; on: boolean };
  /** Something didn't fit in the last time. */
  isFull: boolean;
}
/** What a change makes of it. */
export interface Next extends Partial<State> {
  isFull?: boolean;
}
export interface Rules {
  allow: Allowed;
  most: number;
  /** It can be read and copied, and that's all. */
  isLocked: boolean;
  onValueChange?: (html: string) => void;
}
