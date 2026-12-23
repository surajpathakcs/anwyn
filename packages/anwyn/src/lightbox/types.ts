import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface LightboxPhoto {
  /** The picture in the gallery, and the first thing shown when it opens. */
  src: string;
  alt: string;
  /** The size of `src` in pixels. Only the shape matters: it keeps the page from moving as pictures load. */
  width: number;
  height: number;
  /** A larger file, loaded when the photo is opened. */
  full?: string;
  caption?: ReactNode;
}

export interface LightboxLabels {
  /** The viewer's name for screen readers. */
  viewer: string;
  close: string;
  previous: string;
  next: string;
  count: (at: number, total: number) => string;
}

export interface LightboxProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue"> {
  photos: readonly LightboxPhoto[];
  /** About how many photos go in a row of the gallery. Default 3. */
  columns?: number;
  /** Your own layout: called for each photo. Call `open` when it's pressed. */
  children?: (photo: LightboxPhoto, index: number, open: () => void) => ReactNode;
  /** Which photo is open, if you keep track of it yourself. null is closed. */
  open?: number | null;
  /** The photo to start open. Default null. */
  defaultOpen?: number | null;
  /** Called with a photo's index when it's shown, and null when the viewer closes. */
  onOpenChange?: (open: number | null) => void;
  /** Words for screen readers and the count, to translate. */
  labels?: Partial<LightboxLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
