// The table and its photos in the DOM: measuring, keeping photos on the table, writing their transforms.
import { DEG, clamp } from "../internal/math";
import { createBodies, type Bodies } from "./bodies";
import type { Jitter } from "./scatter";
import { boundsFor, type Bounds } from "./toss";

const LIFT_SCALE = 0.045;
export const PHOTO = ".anwyn-develop-photo";

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** The table's shared state, handed to every part of the engine. */
export interface Desk {
  root: HTMLElement;
  buttons: readonly HTMLButtonElement[];
  imgs: readonly HTMLImageElement[];
  jitters: readonly Jitter[];
  /** How many photos. */
  n: number;
  /** Reduced motion. */
  still: boolean;
  bodies: Bodies;
  /** Scratch: the bounds last computed by `fit`. */
  box: Bounds;
  tableW: number;
  tableH: number;
  /** The table's inner top-left on screen, as last read. */
  rectL: number;
  rectT: number;
  /** The highest z-index given out. */
  top: number;
}

export function createDesk(
  root: HTMLElement,
  buttons: readonly HTMLButtonElement[],
  imgs: readonly HTMLImageElement[],
  jitters: readonly Jitter[],
  still: boolean,
): Desk {
  const n = imgs.length;
  return {
    root,
    buttons,
    imgs,
    jitters,
    n,
    still,
    bodies: createBodies(n),
    box: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
    tableW: 0,
    tableH: 0,
    rectL: 0,
    rectT: 0,
    top: n,
  };
}

export function writeTransform(desk: Desk, i: number): void {
  const { x, y, rot, lift, homeX, homeY } = desk.bodies;
  desk.buttons[i].style.transform =
    `translate(${r2(x[i] - homeX[i])}px, ${r2(y[i] - homeY[i])}px) rotate(${r2(rot[i])}deg) scale(${r2(1 + LIFT_SCALE * lift[i])})`;
}

/** Bounds for photo i turned by `angle` degrees: its turned bounding box stays on the table. */
export function fit(desk: Desk, i: number, angle: number): void {
  const { w, h } = desk.bodies;
  const a = angle * DEG;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  boundsFor(desk.tableW, desk.tableH, w[i] * c + h[i] * s, w[i] * s + h[i] * c, desk.box);
}

export function limit(desk: Desk, i: number): void {
  const { x, y, rot } = desk.bodies;
  fit(desk, i, rot[i]);
  x[i] = clamp(x[i], desk.box.minX, desk.box.maxX);
  y[i] = clamp(y[i], desk.box.minY, desk.box.maxY);
}

export function measure(desk: Desk): void {
  const { x, y, rot, w, h, homeX, homeY, jx, jy, baseRot, moved } = desk.bodies;
  desk.tableW = desk.root.clientWidth;
  desk.tableH = desk.root.clientHeight;
  for (let i = 0; i < desk.n; i++) {
    const b = desk.buttons[i];
    const ox = x[i] - homeX[i];
    const oy = y[i] - homeY[i];
    w[i] = b.offsetWidth;
    h[i] = b.offsetHeight;
    homeX[i] = b.offsetLeft + w[i] / 2;
    homeY[i] = b.offsetTop + h[i] / 2;
    jx[i] = (desk.jitters[i].jx / 100) * w[i];
    jy[i] = (desk.jitters[i].jy / 100) * h[i];
    baseRot[i] = desk.jitters[i].rot;
    if (moved[i]) {
      x[i] = homeX[i] + ox;
      y[i] = homeY[i] + oy;
      limit(desk, i);
      writeTransform(desk, i);
    } else {
      x[i] = homeX[i] + jx[i];
      y[i] = homeY[i] + jy[i];
      rot[i] = baseRot[i];
    }
  }
}

export function readRect(desk: Desk): void {
  const r = desk.root.getBoundingClientRect();
  desk.rectL = r.left + desk.root.clientLeft;
  desk.rectT = r.top + desk.root.clientTop;
}

export function ensureMoved(desk: Desk, i: number): void {
  const { moved, z } = desk.bodies;
  if (!moved[i]) {
    moved[i] = 1;
    writeTransform(desk, i);
  }
  z[i] = ++desk.top;
  desk.buttons[i].style.zIndex = String(desk.top);
}

/** Which photo an event came from, or -1. */
export function indexOf(desk: Desk, target: EventTarget | null): number {
  if (!(target instanceof Element)) return -1;
  const b = target.closest(PHOTO);
  if (!b || !desk.root.contains(b)) return -1;
  const i = Number(b.getAttribute("data-anwyn-index"));
  return Number.isInteger(i) && i >= 0 && i < desk.n && desk.buttons[i] === b ? i : -1;
}
