import type { ComponentPropsWithRef, RefObject } from "react";
import type { Theme } from "../internal/media";

export interface CropArea {
  /** From the left edge of the turned photo, in its own pixels. */
  x: number;
  /** From the top edge of the turned photo, in its own pixels. */
  y: number;
  /** Width in the photo's own pixels, after the turn. */
  width: number;
  /** Height in the photo's own pixels, after the turn. */
  height: number;
  /** Quarter turns to the right, in degrees. */
  turn: 0 | 90 | 180 | 270;
}

export interface CropLabels {
  /** The stage's name. Default "Move the photo". */
  photo: string;
  /** The slider's name. Default "Zoom". */
  zoom: string;
  /** After the figure in the slider's value text, as in "1.4 times". Default "times". */
  times: string;
  /** The turn button's name. Default "Turn". */
  turn: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Use photo". */
  done: string;
  /** Shown when the photo can't be opened or read. Default "This photo can't be opened". */
  failed: string;
  /** Read after the stage's name: how to work it. */
  help: string;
}

export interface CropProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The photo: an address, or a file or blob. */
  src: string | Blob;
  /** What the photo shows, for screen readers. */
  alt: string;
  /** The frame's width divided by its height. Default 1. */
  ratio?: number;
  /** The frame's shape. Default "round" when `ratio` is 1, else "rect". The result is a rectangle either way. */
  shape?: "round" | "rect";
  /** The result's width in px, never more than what's in the frame. Default 512. */
  size?: number;
  /** The result's file type. A jpeg gets a white ground. Safari can't write webp and gives a png. Default "image/jpeg". */
  type?: "image/jpeg" | "image/webp" | "image/png";
  /** From 0 to 1, for jpeg and webp. Default 0.9. */
  quality?: number;
  /** How many times closer than covering the frame it can go. Default 4. */
  maxZoom?: number;
  /** Needed for a photo from another site, which must also allow it (CORS). */
  crossOrigin?: "anonymous" | "use-credentials";
  /** Called with the cut picture and which part of the photo it is. */
  onDone: (result: Blob, area: CropArea) => void;
  /** Shows the Cancel button, and is called by it. */
  onCancel?: () => void;
  /** Where a picture of the result flies to. */
  into?: RefObject<HTMLElement | null>;
  /** Words to use instead of the English ones. */
  labels?: Partial<CropLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
