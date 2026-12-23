// Which part of the photo is in the frame, and how it turns. Pure: no DOM.

import type { Size } from "../internal/box";
import { lerp } from "../internal/math";
import type { View } from "../internal/view";
import type { CropArea } from "./types";

export type Turn = CropArea["turn"];

export const quarter = (turns: number): Turn => ((((turns % 4) + 4) % 4) * 90) as Turn;

export const turned = (natural: Size, turn: Turn): Size =>
  turn % 180 === 0 ? natural : { width: natural.height, height: natural.width };

/** How big the turned photo is drawn, in px per pixel of its own, to just cover the frame. */
export const cover = (natural: Size, turn: Turn, frame: Size): number => {
  const photo = turned(natural, turn);
  return Math.max(frame.width / photo.width, frame.height / photo.height);
};

/** The turned photo at zoom 1. */
export const pictureSize = (natural: Size, turn: Turn, frame: Size): Size => {
  const photo = turned(natural, turn);
  const by = cover(natural, turn, frame);
  return { width: photo.width * by, height: photo.height * by };
};

/** The frame's part of the photo, in whole pixels of the turned photo. */
export function areaOf(natural: Size, turn: Turn, frame: Size, view: View): CropArea {
  const photo = turned(natural, turn);
  const by = cover(natural, turn, frame) * view.scale;
  const width = Math.max(1, Math.min(photo.width, Math.round(frame.width / by)));
  const height = Math.max(1, Math.min(photo.height, Math.round(frame.height / by)));
  const from = (all: number, part: number, moved: number): number =>
    Math.max(0, Math.min(all - part, Math.round((all - part) / 2 - moved / by)));
  return { x: from(photo.width, width, view.x), y: from(photo.height, height, view.y), width, height, turn };
}

/**
 * The view after a quarter turn to the right, with what was in the frame's middle still there. Not held yet:
 * a frame that isn't square may need the photo moved.
 */
export function quarterTurn(view: View, natural: Size, turn: Turn, frame: Size): View {
  const by = cover(natural, quarter(turn / 90 + 1), frame) / cover(natural, turn, frame);
  return { scale: view.scale, x: -view.y * by + 0, y: view.x * by + 0 };
}

/** How the photo is drawn: its angle, its px per own pixel, and which point of it is in the middle. */
export interface Shot {
  angle: number;
  size: number;
  /** From the photo's middle, in its own pixels, before any turn. */
  fx: number;
  fy: number;
}

const spin = (x: number, y: number, degrees: number): [number, number] => {
  const a = (degrees * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [x * cos - y * sin, x * sin + y * cos];
};

export function shotOf(view: View, turns: number, natural: Size, frame: Size): Shot {
  const angle = turns * 90;
  const size = cover(natural, quarter(turns), frame) * view.scale;
  const [fx, fy] = spin(-view.x / size, -view.y / size, -angle);
  return { angle, size, fx, fy };
}

/** Part of the way from one to the other. */
export const between = (a: Shot, b: Shot, t: number): Shot => ({
  angle: lerp(a.angle, b.angle, t),
  size: lerp(a.size, b.size, t),
  fx: lerp(a.fx, b.fx, t),
  fy: lerp(a.fy, b.fy, t),
});

/** Where the photo's middle goes, from the frame's. */
export function placeOf({ angle, size, fx, fy }: Shot): { x: number; y: number } {
  const [x, y] = spin(fx * size, fy * size, angle);
  return { x: -x + 0, y: -y + 0 };
}

/** Undoes `resist`: where the finger would be for the photo to be here. */
export function unresist(at: number, limit: number): number {
  const over = Math.abs(at) - limit;
  return over <= 0 ? at : Math.sign(at) * (limit + over * 3);
}
