import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface LetterProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** What's written in the letter. Any content; it sets the letter's height. Always read in full by screen readers. */
  children: ReactNode;
  /** Up to two characters pressed into the wax (initials). "" leaves the wax plain; false leaves the letter unsealed. Default "". */
  seal?: string | false;
  /** Whether the letter is open. Give it to control the letter yourself (with `onOpenChange`). */
  open?: boolean;
  /** Whether it starts open when you don't control it. Default false. */
  defaultOpen?: boolean;
  /** Called when the letter wants to open or fold: when it scrolls into place, scrolls back away, or focus moves into it. */
  onOpenChange?: (open: boolean) => void;
  /** Whether it folds itself up again when you scroll back up past it. Default true. */
  refold?: boolean;
  /** Which palette the paper and wax use. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
