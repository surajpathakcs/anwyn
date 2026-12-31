import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** One picture on the strip. */
export interface GlassCarouselItem {
  /** The picture. To be bent it has to come from your own site, or be served with CORS. */
  src: string;
  /** What it shows, for those who can't see it. */
  alt: string;
  /** Its name, shown under the strip while it's in the middle. */
  title?: string;
  /** Where a click on it leads. */
  href?: string;
  /** Its width divided by its height. The picture is cropped to fit. Default 0.8. */
  ratio?: number;
}

/** The words the carousel says to screen readers. */
export interface GlassCarouselLabels {
  /** The arrow back. Default "Previous". */
  previous?: string;
  /** The arrow on. Default "Next". */
  next?: string;
  /** Names a picture's place, counting from 1. Default "2 of 6". */
  slide?: (n: number, of: number) => string;
}

/** Props of `GlassCarousel`. */
export interface GlassCarouselProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Its name for screen readers. */
  label: string;
  /** The pictures, in order. After the last comes the first again. */
  items: readonly GlassCarouselItem[];
  /** How strongly the sides bend: 0 to 2. 0 is flat. Default 1. */
  bend?: number;
  /** The picture in the middle, counting from 0, if you keep track of it yourself. */
  index?: number;
  /** The picture to start on. Default 0. */
  defaultIndex?: number;
  /** Called when another picture is heading for the middle. */
  onIndexChange?: (index: number) => void;
  /** Set it for pictures from another site that sends CORS headers. */
  crossOrigin?: "anonymous" | "use-credentials";
  /** Words for screen readers. */
  labels?: GlassCarouselLabels;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
