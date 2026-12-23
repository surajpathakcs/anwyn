import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** The root's lifecycle word (`data-anwyn-state`). */
export type DevelopState = "latent" | "developing" | "developed" | "still";

/** One photo on the table. */
export interface DevelopPhoto {
  /** The picture. Any URL an <img> can load (no CORS needed). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if the caption says it all. */
  alt: string;
  /** Written on the white strip under the picture. Keep it short: one or two lines. */
  caption?: string;
  /** A stable identity, so adding or reordering photos keeps each one's place and development. Default: `src`. */
  id?: string;
  /** Passed to the <img>. */
  srcSet?: string;
  /** Passed to the <img>. Default "(max-width: 640px) 45vw, 14rem". */
  sizes?: string;
  /** Which part of the picture stays in the square window, as [x, y] from 0 to 1 (like object-position). Default [0.5, 0.5]. */
  focus?: readonly [number, number];
}

/** Words read to screen-reader users. Override them to translate. */
export interface DevelopLabels {
  /** Read after each photo's name. Default "Press Enter to pick it up. Then arrow keys move it, R turns it, Enter puts it down, Escape puts it back." */
  hint?: string;
  /** Announced when a photo is picked up with the keyboard. Default (name) => `Picked up ${name}.` */
  pickedUp?: (name: string) => string;
  /** Announced when it's put down. Default (name) => `Put down ${name}.` */
  putDown?: (name: string) => string;
  /** Announced when Escape puts it back. Default (name) => `Put ${name} back.` */
  putBack?: (name: string) => string;
  /** Name for a photo with no alt and no caption. Default (index, count) => `Photo ${index + 1} of ${count}`. */
  untitled?: (index: number, count: number) => string;
}

export interface DevelopProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The photos, in reading order. Each develops when it comes into view, one after another. */
  photos: readonly DevelopPhoto[];
  /** How long one photo takes to develop, in milliseconds, 0 to 60000. 0 shows them developed. Default 8000. */
  duration?: number;
  /** Changes how the photos are strewn (their small offsets and tilts). Same seed, same table. Default 1. */
  seed?: number;
  /** What a drag on a photo does on touch screens. "scroll": vertical swipes scroll the page; a sideways drag or a long press picks the photo up. "drag": any drag on a photo picks it up (the page doesn't scroll from swipes that start on a photo). Default "scroll". */
  touch?: "scroll" | "drag";
  /** Which palette the photo paper and shadows use. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Screen-reader words. Each one you leave out keeps its default. */
  labels?: DevelopLabels;
}
