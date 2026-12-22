import type { ComponentPropsWithRef } from "react";

export interface DustProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onError"> {
  /** The picture. Any URL an <img> can load. Cross-origin images need CORS (see `crossOrigin`). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if it's purely decorative. */
  alt: string;
  /** Passed to the <img>: lets the browser pick a resolution. */
  srcSet?: string;
  /** Passed to the <img>, with `srcSet`. */
  sizes?: string;
  /** The picture's intrinsic width in px, as on <img>. With `height`, reserves its space before it loads. */
  width?: number;
  /** The picture's intrinsic height in px, as on <img>. */
  height?: number;
  /** Passed to the <img>. Needed for images on another origin, which must also send CORS headers. */
  crossOrigin?: "anonymous" | "use-credentials";
  /** Passed to the <img>. Default "lazy". */
  loading?: "lazy" | "eager";
  /** Size of each square, in CSS pixels, 3 to 24. Grows automatically if the picture would need more than 40,000 squares. Default 6. */
  cell?: number;
  /** Space between squares at rest, in CSS pixels, 0 to half of `cell`. Default 1. */
  gap?: number;
  /** Which part of the picture stays in view when it's cropped to fit, as [x, y] from 0 to 1 (like object-position). Default [0.5, 0.5]. */
  focus?: readonly [number, number];
  /** What a swipe on the picture does on touch screens. "scroll": vertical swipes scroll the page, sideways drags blow the dust. "blow": every drag blows the dust and the page doesn't scroll from it. Default "scroll". */
  touch?: "scroll" | "blow";
  /** Whether the picture gathers in from a loose cloud the first time it comes into view. Default true. */
  gatherOnEnter?: boolean;
  /** Accessible name of the scatter button. Default "Scatter the picture". */
  scatterLabel?: string;
  /** Called when the picture is scattered (by click, tap or keyboard). */
  onScatter?: () => void;
}

export type DustState = "loading" | "ready" | "still" | "fallback" | "error";
