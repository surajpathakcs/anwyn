// What the gallery takes from outside.
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface GalleryPhoto {
  /** Names the photo. Keeps it the same picture while the wall rearranges. */
  id: string;
  /** The picture's address. */
  src: string;
  /** What's in the picture. */
  alt: string;
  /** The picture's width in pixels. Only the shape matters. */
  width: number;
  /** The picture's height in pixels. */
  height: number;
  /** Other sizes of the picture, as an img's srcset. */
  srcSet?: string;
  /** A few words about it. */
  caption?: ReactNode;
  /** The kinds it belongs to. Each becomes a chip. */
  tags?: readonly string[];
}

export interface GalleryLabels {
  /** The chip that shows everything. */
  all: string;
  /** The chips' name for screen readers. */
  filter: string;
  /** Said after choosing a kind. */
  photos: (n: number) => string;
  /** A photo button's name. */
  open: (alt: string) => string;
}

export interface GalleryProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onSelect"> {
  /** The photos, in order. */
  photos: readonly GalleryPhoto[];
  /** Rows of one height, or columns of one width. Default "rows". */
  layout?: "rows" | "columns";
  /** The row's height or the column's width to aim at, in px. Default 260. */
  size?: number;
  /** The space between photos, in px. Default 12. */
  gap?: number;
  /** Whether to show the chips. Default: when a photo has tags. */
  filters?: boolean;
  /** The chosen kind, if you keep track of it yourself. "" is all. */
  tag?: string;
  /** The kind to start with. Default "" (all). */
  defaultTag?: string;
  /** Called with the kind when one is chosen. "" is all. */
  onTagChange?: (tag: string) => void;
  /** Makes every photo a button. `index` is the photo's place in `photos`. */
  onSelect?: (photo: GalleryPhoto, index: number) => void;
  /** Draws the picture yourself, for next/image. Put `className` and `style` on the img. */
  renderPhoto?: (photo: GalleryPhoto, props: { className: string; style: CSSProperties }) => ReactNode;
  /** Words seen or heard, to translate. */
  labels?: Partial<GalleryLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
