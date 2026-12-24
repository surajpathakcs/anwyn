import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface ApproachProps extends Omit<ComponentPropsWithRef<"section">, "title"> {
  /** The picture: an img, next/image, video or any element. It's made to cover. */
  media: ReactNode;
  /** What appears over the picture once it fills the window. */
  children?: ReactNode;
  /** The photo as it starts, in the middle of the window. */
  from?: {
    /** A CSS length; a percentage is of the window's width. Default "min(60%, 40rem)". */
    width?: string;
    /** Width divided by height. Default 1.5. */
    ratio?: number;
    /** Its corners, as a CSS length. Default "1em". */
    radius?: string;
  };
  /** Large words the picture grows through. They break at a `<br>`, or else in the middle. */
  title?: ReactNode;
  /** How much scrolling the approach takes, in window heights, 0.25 to 6. Default 1.5. */
  length?: number;
  /** How dark the picture goes under the words, 0 to 1. Default 0.35. */
  shade?: number;
  /** Which palette the title over the page uses. "auto" follows your site's switch, or else the system. Default "auto". */
  theme?: Theme;
}
