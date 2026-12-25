import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface LoaderProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /** What it looks like. Default "ring". */
  kind?: "ring" | "dots" | "leaf" | "line";
  /** How tall the mark is, in pixels; a line is as wide as six of it. Default 32. */
  size?: number;
  /** What screen readers hear when it appears. Default "Loading". */
  label?: string;
  /** How long it stays unseen, in milliseconds, so that quick work never flashes. Default 300. */
  after?: number;
  /** What to say as the wait goes on, each `after` so many milliseconds. It's shown under the mark, and read out. */
  late?: readonly { after: number; text: ReactNode }[];
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
