import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface AccordionItem {
  /** Names the row in `value`. */
  id: string;
  /** What the row says, open or closed. */
  title: ReactNode;
  /** What it opens to. */
  content: ReactNode;
  /** It can't be opened or closed. */
  disabled?: boolean;
}

export interface AccordionProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue"> {
  items: readonly AccordionItem[];
  /** Whether several rows can be open at once. Default false. */
  multiple?: boolean;
  /** The ids of the open rows, if you keep track of them yourself. */
  value?: readonly string[];
  /** The ids of the rows open at the start. Default: none. */
  defaultValue?: readonly string[];
  /** Called with the ids of the open rows when that changes. */
  onValueChange?: (value: string[]) => void;
  /** The level of each title's heading, to fit the page's outline. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
