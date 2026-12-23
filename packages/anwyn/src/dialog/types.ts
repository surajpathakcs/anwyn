import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

/** Where it comes to rest: in the middle, or against an edge as a drawer. */
export type DialogSide = "center" | "right" | "bottom";

export interface DialogProps extends Omit<ComponentPropsWithRef<"dialog">, "title" | "open" | "onClose"> {
  /** Whether it's open. Keep the dialog mounted and change this, so it can leave as well as it came. */
  open: boolean;
  /** Called when the visitor asks to close it: the close button, Escape, a press outside or a drag. */
  onClose: () => void;
  /** Its heading, which is also its name for screen readers. */
  title: ReactNode;
  /** A line under the heading. Screen readers read it out when the dialog opens. */
  text?: ReactNode;
  children?: ReactNode;
  /** Where it comes to rest. On narrow screens "center" becomes "bottom", nearer the thumb. Default "center". */
  side?: DialogSide;
  /** The close button's name for screen readers. Default "Close". */
  closeLabel?: string;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
