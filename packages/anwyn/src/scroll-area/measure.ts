// How long the bar is, where it goes, and whether to stay at the end. Pure.
import { clamp } from "../internal/math";

/** The shortest bar that can still be taken hold of (px). */
const SHORTEST = 28;
/** Nearer the end than this is at the end: zoomed pages stop a part of a pixel short (px). */
const NEAR = 2;

/** One direction of a scroller: how much is seen, how much there is, and how far along it is. */
export interface Reach {
  view: number;
  total: number;
  at: number;
}

export const roomIn = ({ view, total }: Reach): number => Math.max(0, total - view);
export const scrolls = (reach: Reach): boolean => reach.view > 0 && roomIn(reach) >= 1;
export const isAtEnd = (reach: Reach): boolean => reach.at >= roomIn(reach) - NEAR;

/** The bar's length on a rail, and how far it can go. */
export function barOn(rail: number, reach: Reach): { length: number; travel: number } {
  if (rail <= 0 || !scrolls(reach)) return { length: 0, travel: 0 };
  const length = clamp((rail * reach.view) / reach.total, Math.min(SHORTEST, rail), rail);
  return { length, travel: rail - length };
}

/** How far to scroll for the bar to start `px` along its rail. */
export const scrollFor = (px: number, travel: number, reach: Reach): number =>
  travel > 0 ? clamp(px / travel) * roomIn(reach) : 0;

/**
 * Whether it still stays at the end. Only going back lets go: by the time a scroll to the end is heard of, more may
 * have arrived beneath it.
 */
export const staysAtEnd = (was: boolean, before: number, reach: Reach): boolean =>
  isAtEnd(reach) || (was && reach.at >= before - 1);
