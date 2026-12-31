import type { ComponentPropsWithRef, ElementType, ReactElement, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface PeekImage {
  src: string;
  /** What the picture shows, if it says more than the title. It joins the row's link text. */
  alt?: string;
  /** The file's own width, for its shape. */
  width: number;
  /** The file's own height, for its shape. */
  height: number;
  /** As on an img. */
  srcSet?: string;
  /** As on an img. Default: the width it's drawn at. */
  sizes?: string;
}

export interface PeekItem {
  /** Tells the rows apart. */
  id: string;
  /** The line's words, large. */
  title: ReactNode;
  /** Makes the row a link. */
  href?: string;
  /** Called when the row is pressed. Without href the row is a button. */
  onSelect?: () => void;
  /** The row's picture. */
  image?: PeekImage;
  /** Shown instead of image, in a 4:3 frame: a video, say. */
  media?: ReactNode;
  /** At the end of the row: a year, say. */
  meta?: ReactNode;
  /** Quieter, by the title. */
  note?: ReactNode;
}

export interface PeekProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The rows, in order. */
  items: readonly PeekItem[];
  /** The list's name for screen readers. */
  label?: string;
  /** Your link component, used for rows with an href. Default "a". */
  as?: ElementType;
  /**
   * A finished link to make each one from, such as `<Link href="/" />`. Each gets its own `href`. Unlike `as`, it can
   * be given from a server component.
   */
  render?: ReactElement;
  /** The floating picture's width, as a CSS length. Default "18em". */
  size?: string;
  /** Which palette it uses. Default "auto". */
  theme?: Theme;
}
