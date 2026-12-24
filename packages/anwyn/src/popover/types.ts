import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import type { Theme } from "../internal/media";

/** Which side of its button the panel is on. */
export type PopoverSide = "top" | "bottom" | "left" | "right";
/** Which edge of its button the panel lines up with. */
export type PopoverAlign = "start" | "center" | "end";

/** `className`, `style`, `ref` and all other props go to the panel. */
export interface PopoverProps extends Omit<ComponentPropsWithRef<"div">, "children" | "content" | "title"> {
  /** The button. It has to pass on its `ref` and props such as `onClick` to a real element. */
  children: ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  /** What the panel holds, or a function that is given a way to close it. It's only there while the panel is open. */
  content: ReactNode | ((close: () => void) => ReactNode);
  /** The panel's name for screen readers. Without it, the button names it. */
  label?: string;
  /** The side it prefers. It takes another when there's no room. Default "bottom". */
  side?: PopoverSide;
  /** Which edge of the button it lines up with. Default "center". */
  align?: PopoverAlign;
  /** Whether it's open, if you keep track of that yourself. */
  open?: boolean;
  /** Whether it starts open. Default false. */
  defaultOpen?: boolean;
  /** Called when the visitor opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /**
   * "hover" opens it under a resting mouse too, and on keyboard focus, and leaves the focus where it is. Default
   * "press".
   */
  openOn?: "press" | "hover";
  /** Draws a small arrow towards the button. Default false. */
  arrow?: boolean;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
