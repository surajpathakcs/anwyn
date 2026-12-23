import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface Tab {
  /** Names the tab in `value`. */
  id: string;
  /** What the tab says. */
  label: ReactNode;
  /** What it shows. Leave it out of every tab to use them as a plain switch. */
  content?: ReactNode;
}

export interface TabsProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue"> {
  tabs: readonly Tab[];
  /** The list's name for screen readers, such as "Season". */
  label: string;
  /** The chosen tab's id, if you keep track of it yourself. */
  value?: string;
  /** The tab to start with. Default: the first. */
  defaultValue?: string;
  /** Called with a tab's id when it's chosen. */
  onValueChange?: (id: string) => void;
  /**
   * What marks the chosen tab: a "pill" behind it or a "line" under it. Default "pill".
   * Exception to CONVENTIONS §4.8: the two are different shapes of control, for a few choices and for a page's sections.
   */
  mark?: "pill" | "line";
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
