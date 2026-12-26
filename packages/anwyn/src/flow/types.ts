import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export type FlowStatus = "waiting" | "running" | "done" | "failed";

export interface FlowStep {
  id: string;
  /** What it's called. Screen readers use it too. */
  title: string;
  /** A quieter second line. */
  text?: ReactNode;
  /** A small drawing before the title. */
  icon?: ReactNode;
  /** How it's going, for something that runs. */
  status?: FlowStatus;
  /** Where its top left corner is. Without both, it's given a place by what it's joined to. */
  x?: number;
  y?: number;
}

export interface FlowLine {
  /** Default: made of the two ends, which is enough unless two lines join the same steps. */
  id?: string;
  /** The step it leaves, by its id. */
  from: string;
  /** The step it goes to. */
  to: string;
  /** A word or two in its middle, such as "Yes". */
  label?: string;
  /** Something is going along it now. */
  active?: boolean;
}

export interface FlowLabels {
  /** Default "Zoom in", "Zoom out" and "Show all of it". */
  zoomIn: string;
  zoomOut: string;
  fit: string;
  /** Names the handle a line is drawn from. Default "Join Review to another step". */
  join: (title: string) => string;
  /** Said when joining starts. Default "Choose the step it goes to. Escape stops." */
  joining: string;
  /** Default "Joined Review to Send". */
  joined: (from: string, to: string) => string;
  /** Default "Remove Review" and "Remove the line from Review to Send". */
  remove: (title: string) => string;
  removeLine: (from: string, to: string) => string;
  /** Default "Goes to Send, Archive". */
  goesTo: (titles: string) => string;
  /** Default "waiting", "running", "done" and "failed". */
  status: Readonly<Record<FlowStatus, string>>;
}

export interface FlowProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  steps: readonly FlowStep[];
  lines: readonly FlowLine[];
  /** Says what it shows, for screen readers. */
  label: string;
  /** Which way it goes. "auto" is right, and down in a narrow place such as a phone. Default "auto". */
  direction?: "auto" | "right" | "down";
  /** Called when a step has been put somewhere else. Giving it lets them be moved. */
  onMove?: (id: string, place: { x: number; y: number }) => void;
  /** Called when a line is drawn from one step to another. Giving it adds a handle to each step. */
  onJoin?: (from: string, to: string) => void;
  /** Whether two steps may be joined. By default any two that aren't yet, but not one to itself. */
  canJoin?: (from: string, to: string) => boolean;
  /** Called to take a step away, and with it the lines that touch it. Giving it adds a cross to the chosen step. */
  onRemoveStep?: (id: string) => void;
  /** Called to take a line away. */
  onRemoveLine?: (line: FlowLine) => void;
  /** Called when a step is pressed, or Enter on it. */
  onStepPress?: (id: string) => void;
  /** Draws the inside of a step yourself. */
  renderStep?: (step: FlowStep) => ReactNode;
  /** Any of the words it says. */
  labels?: Partial<FlowLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
