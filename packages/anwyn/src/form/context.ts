import { createContext } from "react";
import type { FormLabels, FormStatus } from "./types";

export interface Item {
  name: string;
  message: string;
  /** What the field is called. Empty when there is no field to go to. */
  label: string;
}

export interface FormShared {
  status: FormStatus;
  labels: FormLabels;
  /** What the line above the button lists. */
  items: readonly Item[];
  go: (name: string) => void;
  back: () => void;
  /** A FormSummary says it is here, and so shows the line itself. */
  register: () => () => void;
}

export interface StepShared {
  shown: boolean;
  first: boolean;
}

export const FormContext = createContext<FormShared | null>(null);
export const StepContext = createContext<StepShared | null>(null);
