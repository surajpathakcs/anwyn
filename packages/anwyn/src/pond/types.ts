import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export interface PondBaseProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onError"> {
  /** Whether small drops land on the water by themselves now and then. Default true. */
  ambient?: boolean;
  /** What a swipe on the water does on touch screens. "scroll": vertical swipes scroll the page, sideways drags and taps make ripples. "ripple": every drag makes ripples and the page doesn't scroll from it. Default "scroll". */
  touch?: "scroll" | "ripple";
  /** How strongly the ripples bend what's underneath, 0 to 2. 1 bends up to 18 CSS px. Default 1. */
  strength?: number;
  /** Which palette the water's tint and light use. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Accessible name of the keyboard button that drops a stone. Default "Drop a stone". */
  stoneLabel?: string;
}

/** A picture under still water. */
export interface PondImageProps extends PondBaseProps {
  /** The picture under the water. Cross-origin images need CORS (see `crossOrigin`). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if it's purely decorative. */
  alt: string;
  /** As on <img>. */
  srcSet?: string;
  /** As on <img>. */
  sizes?: string;
  /** Intrinsic width in px, as on <img>. With `height`, reserves the space before it loads. */
  width?: number;
  /** Intrinsic height in px, as on <img>. */
  height?: number;
  /** As on <img>. Needed for images from another origin, which must also be served with CORS. */
  crossOrigin?: "anonymous" | "use-credentials";
  /** Default "lazy". */
  loading?: "lazy" | "eager";
  /** Which part stays in view when cropped to fit, [x, y] from 0 to 1. Default [0.5, 0.5]. */
  focus?: readonly [number, number];
  children?: never;
}

/** Any content under still water. */
export interface PondContentProps extends PondBaseProps {
  /**
   * Anything, under the water. The water can't bend live content, so over children it shows only the
   * surface: light catching the ripples and their soft shading. Your content stays sharp and usable.
   */
  children: ReactNode;
  src?: never;
  alt?: never;
}

/** A picture (or any content) under still water. */
export type PondProps = PondImageProps | PondContentProps;

export type PondState = "loading" | "ready" | "still" | "fallback" | "error";

/** Both kinds of props at once, for destructuring. */
export interface Loose extends PondBaseProps {
  src?: string;
  alt?: string;
  srcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
  crossOrigin?: "anonymous" | "use-credentials";
  loading?: "lazy" | "eager";
  focus?: readonly [number, number];
  children?: ReactNode;
}

/** What the running water offers to the component's handlers. */
export interface Control {
  refresh(colours: boolean): void;
  sync(): void;
  stone(): void;
  move(e: PointerEvent): void;
  down(e: PointerEvent): void;
  up(e: PointerEvent): void;
  leave(): void;
}

export interface Run {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  img: HTMLImageElement | null;
  content: HTMLElement | null;
  still: boolean;
  fx: number;
  fy: number;
  strength: { readonly current: number };
  ambient: { readonly current: boolean };
  control: { current: Control | null };
  setState: (state: PondState) => void;
}
