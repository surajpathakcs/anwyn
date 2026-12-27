import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** One thing to choose. */
export interface QuestionOption {
  value: string;
  label: string;
  /** A line under the label. */
  text?: ReactNode;
}

/** One question. */
export interface Question {
  id: string;
  title: string;
  /** A line under the title. */
  text?: ReactNode;
  options: readonly QuestionOption[];
  /** Takes more than one answer. Default false. */
  multiple?: boolean;
  /** Also takes an answer in the reader's own words. Default false. */
  other?: boolean;
  /** May be left without an answer. Default false. */
  optional?: boolean;
}

/** The words Questions says itself. */
export interface QuestionsLabels {
  /** Where you are. Default "2 of 4". */
  place?: (at: number, count: number) => string;
  back?: string;
  next?: string;
  /** In place of `next`, when an optional question has no answer. */
  pass?: string;
  /** Leaves all the questions. Shown with `onSkip`. */
  skip?: string;
  /** The field for own words. */
  other?: string;
  /** When there's no answer yet, to go on with. */
  choose?: string;
  write?: string;
  /** Over the answers at the end. */
  summary?: string;
  /** Read out with each answer there. */
  change?: string;
  none?: string;
  send?: string;
  sending?: string;
  sent?: string;
  /** When `onDone` rejects. */
  lost?: string;
  /** When `onDone` has said nothing for some seconds. */
  slow?: string;
  /** In place of `send` then. */
  again?: string;
}

/** Each question's id, with the values chosen. Own words come last, as they were written. */
export type Answers = Record<string, string[]>;

/** Props of Questions. */
export interface QuestionsProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The questions, in order. More may come. */
  items: readonly Question[];
  /** Called with the answers. If it returns a promise that rejects, everything stays, to be sent again. */
  onDone: ((answers: Answers) => void) | ((answers: Answers) => Promise<unknown>);
  /** Adds a button that leaves all the questions. */
  onSkip?: () => void;
  /** The words it says itself, in your language. */
  labels?: QuestionsLabels;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
