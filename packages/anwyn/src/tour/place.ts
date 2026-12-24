// Where the opening and the card go. Pure: no DOM.
import type { TourSide } from "./types";

export interface Size {
  width: number;
  height: number;
}
export interface Box extends Size {
  left: number;
  top: number;
}
export interface Spot {
  x: number;
  y: number;
  side: TourSide | "middle" | "edge";
}

/** How much bigger than the thing the opening is, on every side. */
export const PAD = 8;
/** Between the opening and the card, and between the card and the window's edge. */
const GAP = 12;
/** Narrower than this, the card goes to an edge. */
export const PHONE = 640;

/** The opening around a thing, or a point in the middle of the window for none. */
export function openingFor(thing: Box | null, view: Size): Box {
  if (!thing) return { left: view.width / 2, top: view.height / 2, width: 0, height: 0 };
  return {
    left: thing.left - PAD,
    top: thing.top - PAD,
    width: thing.width + PAD * 2,
    height: thing.height + PAD * 2,
  };
}

/** The opening's corners: the thing's own radius, as css computed it, and the padding. */
export function radiusFor(css: string, thing: Size): number {
  const own = parseFloat(css) || 0;
  const smaller = Math.min(thing.width, thing.height);
  return Math.min(css.trim().endsWith("%") ? (smaller * own) / 100 : own, smaller / 2) + PAD;
}

const within = (value: number, size: number, room: number): number => Math.max(GAP, Math.min(value, room - size - GAP));

/** How much of the opening's height a card at `y` would cover. */
const covered = (y: number, card: Size, hole: Box): number =>
  Math.max(0, Math.min(y + card.height, hole.top + hole.height) - Math.max(y, hole.top));

/** The lower edge of the window, or the upper when that covers less of the thing. */
function atEdge(hole: Box, card: Size, view: Size): Spot {
  const low = within(view.height, card.height, view.height);
  const y = covered(low, card, hole) > covered(GAP, card, hole) ? GAP : low;
  return { x: within((view.width - card.width) / 2, card.width, view.width), y, side: "edge" };
}

/** The card's top left corner, always whole in the window. */
export function placeCard(hole: Box | null, card: Size, view: Size, wanted?: TourSide, rtl = false): Spot {
  if (!hole) {
    return {
      x: within((view.width - card.width) / 2, card.width, view.width),
      y: within((view.height - card.height) / 2, card.height, view.height),
      side: "middle",
    };
  }
  if (view.width < PHONE) return atEdge(hole, card, view);
  const room: Record<TourSide, boolean> = {
    top: hole.top - card.height - GAP * 2 >= 0,
    bottom: hole.top + hole.height + card.height + GAP * 2 <= view.height,
    left: hole.left - card.width - GAP * 2 >= 0,
    right: hole.left + hole.width + card.width + GAP * 2 <= view.width,
  };
  const order: TourSide[] = ["bottom", "top", rtl ? "left" : "right", rtl ? "right" : "left"];
  const side = wanted && room[wanted] ? wanted : order.find((each) => room[each]);
  if (!side) return atEdge(hole, card, view);
  const beside = side === "left" || side === "right";
  const x = beside
    ? side === "left"
      ? hole.left - GAP - card.width
      : hole.left + hole.width + GAP
    : hole.left + (hole.width - card.width) / 2;
  const y = beside
    ? hole.top + (hole.height - card.height) / 2
    : side === "top"
      ? hole.top - GAP - card.height
      : hole.top + hole.height + GAP;
  // A thing that's partly off the window doesn't take the card with it.
  return { x: within(x, card.width, view.width), y: within(y, card.height, view.height), side };
}
