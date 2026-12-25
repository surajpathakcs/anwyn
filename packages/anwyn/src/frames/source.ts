import { clamp } from "../internal/math";
import type { FrameSource } from "./types";

/** What an address leads to, by its ending. Anything else is a page. */
export function sourceOf(src: string): FrameSource {
  if (/^data:image\//i.test(src) || /^data:video\//i.test(src)) return /^data:i/i.test(src) ? "picture" : "video";
  const path = src.split(/[?#]/)[0];
  if (/\.(avif|gif|jpe?g|png|svg|webp)$/i.test(path)) return "picture";
  return /\.(m4v|mov|mp4|ogv|webm)$/i.test(path) ? "video" : "page";
}

/** Where a frame stands, all in px: its top from the top of the view, its height, the view's, and the page's. */
export interface Standing {
  top: number;
  height: number;
  view: number;
  /** How far the page is scrolled, and how far it can be. */
  scrolled: number;
  most: number;
}

/**
 * How far what's inside has moved on, 0 to 1. It starts when the frame is well in view and is done before it
 * leaves. Near the top or the bottom of the page there's less way to go, so it takes what there is: always the
 * first of it at the top, always the last at the bottom.
 */
export function shareAt({ top, height, view, scrolled, most }: Standing): number {
  const way = view + height;
  const at = (view - top) / way;
  const from = Math.max(0.25, at - scrolled / way);
  const to = Math.min(0.62, at + (most - scrolled) / way);
  if (to <= from) return at > from ? 1 : 0;
  return clamp((at - from) / (to - from));
}
