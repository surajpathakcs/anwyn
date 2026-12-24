import type { ComponentPropsWithRef, ReactNode, RefObject } from "react";
import type { Theme } from "../internal/media";

/** Which side of the thing the card stands on. */
export type TourSide = "top" | "bottom" | "left" | "right";

/** One stop on the way round. */
export interface TourStep {
  /** The thing to show: a selector or a ref. Without one the card stands in the middle of the window. */
  target?: string | RefObject<Element | null>;
  /** The card's heading. */
  title: string;
  /** The card's words. */
  children?: ReactNode;
  /** The side of the thing to stand on, if there's room. Default: wherever there is room. */
  side?: TourSide;
  /** Called before the thing is looked for: open a panel, say. It may return a promise. */
  onEnter?: () => void | Promise<void>;
  /** The visitor goes on by pressing the thing itself. Default false. */
  press?: boolean;
}

/** The tour's own words. */
export interface TourLabels {
  /** Default "Next". */
  next: string;
  /** Default "Back". */
  back: string;
  /** The last step's button. Default "Done". */
  done: string;
  /** The close button's name. Default "Close". */
  close: string;
  /** Says where you are. Default "2 of 5". */
  count: (n: number, of: number) => string;
}

export interface TourProps extends Omit<ComponentPropsWithRef<"dialog">, "children" | "open"> {
  /** The stops, in order. */
  steps: readonly TourStep[];
  /** Whether the tour is on. Keep it mounted and change this, so it can leave. */
  open: boolean;
  /** Called to end the tour: "done" after the last step, "left" when it's closed early. */
  onOpenChange: (open: boolean, how: "done" | "left") => void;
  /** The step on show, from 0, if you keep it yourself. */
  step?: number;
  /** The step it starts at, from 0. Default 0. */
  defaultStep?: number;
  /** Called when the tour asks for another step. */
  onStepChange?: (step: number) => void;
  /** The tour's words. */
  labels?: Partial<TourLabels>;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
