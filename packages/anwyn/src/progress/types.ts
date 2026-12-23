import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** Whether the work is going on, finished or broken off. */
export type ProgressStatus = "busy" | "done" | "failed";

export interface ProgressProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** 0 to 100. Left out: not known yet. A lower value holds the bar where it is; 0 starts it over. */
  value?: number;
  /** What is being done, shown above the bar and used as its name. */
  label: string;
  /** Default "busy". */
  status?: ProgressStatus;
  /** The figure at the end, from the whole number the bar has reached. Default `${value}%`. */
  format?: (value: number) => string;
  /** A quieter line beneath, such as "3 of 12 photos". */
  note?: ReactNode;
  /** What screen readers hear when it ends. Default { done: "Done", failed: "Failed" }. */
  labels?: { done?: string; failed?: string };
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface StepsStep {
  /** Unique among the steps. */
  id: string;
  /** The step's name. */
  label: string;
  /** A quieter line beneath the name. */
  detail?: ReactNode;
}

export interface StepsProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  steps: readonly StepsStep[];
  /** The index of the step you're on, from 0. The number of steps when all are done. */
  current: number;
  /** With it, finished steps are buttons. */
  onStepSelect?: (index: number) => void;
  /** Default "row", which becomes a column when it has less than 30rem. */
  direction?: "row" | "column";
  /** What screen readers hear after a finished step. Default { done: "Done" }. */
  labels?: { done?: string };
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
