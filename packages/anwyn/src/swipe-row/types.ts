import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** Something that can be done with a row. */
export interface SwipeRowAction {
  /** Unique among the row's actions. */
  id: string;
  /** What it says under its icon. */
  label: string;
  /** Above the label: an svg or a small picture. */
  icon?: ReactNode;
  /**
   * Called when it's tapped, or swiped all the way. After a full swipe the row is folded away first: remove it here.
   * A row still there 400 ms after this has finished comes back.
   */
  onSelect: () => unknown;
  /** "good" is green and "danger" is red. Default "neutral". */
  colour?: "neutral" | "good" | "danger";
}

export interface SwipeRowProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The row. */
  children: ReactNode;
  /** Actions at the start of the row, in reading order: the first is the outermost. Default none. */
  start?: readonly SwipeRowAction[];
  /** Actions at the end of the row, in reading order: the last is the outermost. Default none. */
  end?: readonly SwipeRowAction[];
  /** A swipe most of the way across does the outermost action of that side. Default true. */
  full?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Words for screen readers. `more` is the three dots button. Default "More actions". */
  labels?: { more?: string };
}
