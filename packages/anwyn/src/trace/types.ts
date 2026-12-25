import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** Where a step has got to. "asking" waits for the reader to allow it. */
export type TraceState = "waiting" | "running" | "done" | "failed" | "asking";

/** One thing the assistant does. */
export interface TraceStep {
  /** Stays the same while the step goes on. */
  id: string;
  /** What it does, in a few words. */
  title: ReactNode;
  state: TraceState;
  /** More about it. May still be growing. */
  text?: ReactNode;
  /** What it was given: any data, or JSON as text. Shown folded, as names and values. */
  input?: unknown;
  /** What came of it. */
  output?: ReactNode;
  /** When it began. */
  from?: Date;
  /** When it ended. */
  to?: Date;
}

/** The words Trace says itself. */
export interface TraceLabels {
  /** Before the first step. Default "Getting started". */
  starting?: string;
  /** The end of it, without the time. Default "4 steps", or "4 steps, 1 failed". */
  steps?: (count: number, failed: number) => string;
  /** A length of time in milliseconds. Default "0.4 s", "12 s", "2 min 5 s". */
  time?: (ms: number) => string;
  allow?: string;
  refuse?: string;
  /** In place of the buttons, once your app has taken the answer. */
  allowed?: string;
  refused?: string;
  /** When the answer didn't get through. */
  lost?: string;
  /** When `onDecide` has said nothing for some seconds. The buttons work again. */
  slow?: string;
  /** Read out after a step's title. */
  states?: Partial<Record<TraceState, string>>;
}

/** The same, all filled in. */
export type TraceWords = Required<Omit<TraceLabels, "states">> & { states: Record<TraceState, string> };

/** Props of Trace. */
export interface TraceProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The steps so far, oldest first. They may grow and change at any time. */
  steps: readonly TraceStep[];
  /** More steps may still come, so the line doesn't sum up between two of them. Default false. */
  busy?: boolean;
  /** Whether the story is open, if you keep track of it yourself. */
  open?: boolean;
  /** Whether it starts open. A step that asks opens it either way. Default false. */
  defaultOpen?: boolean;
  /** Called when it's opened or closed, also by a step that asks. */
  onOpenChange?: (open: boolean) => void;
  /**
   * The reader's answer to a step that asks. If it returns a promise that rejects, the buttons come back.
   * Without it there are no buttons. A step whose title or input changes is asked about again.
   */
  onDecide?: ((id: string, allow: boolean) => void) | ((id: string, allow: boolean) => Promise<unknown>);
  /** The name of the whole for screen readers. Default "Steps". */
  label?: string;
  /** The words it says itself, in your language. */
  labels?: TraceLabels;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
