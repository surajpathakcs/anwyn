import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** The words the carousel says to screen readers. */
export interface CarouselLabels {
  /** The arrow back. Default "Previous". */
  previous?: string;
  /** The arrow on. Default "Next". */
  next?: string;
  /** Names a slide and its mark, counting from 1. Default "2 of 6". */
  slide?: (n: number, of: number) => string;
}

/** Props of `Carousel`. */
export interface CarouselProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** Its name for screen readers. */
  label: string;
  /** The slides: each child is one. */
  children?: React.ReactNode;
  /** A slide's width, as a CSS length. A percentage is of the rail. Default "min(78%, 28rem)". */
  size?: string;
  /** The space between slides, as a CSS length. Default "1rem". */
  gap?: string;
  /** Where the current slide rests. Default "center". */
  align?: "start" | "center";
  /** The current slide, counting from 0, if you keep track of it yourself. */
  index?: number;
  /** The slide to start on. Default 0. */
  defaultIndex?: number;
  /** Called when the rail comes to another slide. */
  onIndexChange?: (index: number) => void;
  /** Words for screen readers. */
  labels?: CarouselLabels;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
