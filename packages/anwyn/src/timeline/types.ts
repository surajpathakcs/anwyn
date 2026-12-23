import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface TimelineItem {
  /** Names the entry in `open`. */
  id: string;
  /** What stays beside the entries, such as "2023" or "v2". Neighbours with the same one share it. */
  year?: string;
  /** When in the year, such as "March to June". */
  when?: ReactNode;
  /** What happened. */
  title: ReactNode;
  /** A quieter line under the title, such as a company or a version. */
  place?: ReactNode;
  /** Words that are always shown. */
  text?: ReactNode;
  /** More words, which open in place with a button. */
  detail?: ReactNode;
  /** A picture under the text. */
  media?: ReactNode;
}

export interface TimelineProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The entries, from the top down. */
  items: readonly TimelineItem[];
  /** The list's name for screen readers. */
  label?: string;
  /** The ids of the entries whose detail is open, if you keep track of them yourself. */
  open?: readonly string[];
  /** The ids of the entries open at the start. Default: none. */
  defaultOpen?: readonly string[];
  /** Called with the ids of the open entries when that changes. */
  onOpenChange?: (ids: string[]) => void;
  /** The words on the button which opens and closes a detail. Default "More" and "Less". */
  labels?: { more?: string; less?: string };
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
