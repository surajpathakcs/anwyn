import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface StatLabels {
  up: string;
  down: string;
  same: string;
  /** Before the old figure. */
  was: string;
  /** For the change of a percentage: 40% to 44% is up 4 points. */
  points: string;
  /** Said to screen readers after a change for the good, or not. */
  better: string;
  worse: string;
}

export interface StatProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What the figure is of. */
  label: ReactNode;
  /** The figure. Change it and its digits roll. */
  value: number;
  /** How it's written, as for `Intl.NumberFormat`. */
  format?: Intl.NumberFormatOptions;
  /** Whose writing of numbers. Default "en-US". */
  locale?: string;
  /** What it was before. Says which way it went, and by how much. */
  was?: number;
  /** Which way is good news. Left out, a change is neither. */
  better?: "up" | "down";
  /** Its course so far, oldest first: a small line along the bottom. */
  line?: readonly number[];
  /** A few words under it: since when, out of what. */
  note?: ReactNode;
  /** The words it says by itself. */
  labels?: Partial<StatLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

export interface StatGroupProps extends ComponentPropsWithRef<"div"> {
  /** Which palette the group's ground and lines use. Default "auto". */
  theme?: Theme;
}
