// What an effect is given, and what it gives back.
import type { Board } from "./board";
import type { WordsMark } from "./types";

/** A letter where it really stands, kerning and all. In px from the box's left and top. */
export interface Part {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Shot {
  text: string;
  parts: Part[];
  width: number;
  height: number;
}
export interface Scene {
  /** An empty layer exactly over the new word. The effect fills it. */
  layer: HTMLElement;
  /** The board the flaps are on, with effect="flip". */
  board: Board;
  from: Shot;
  to: Shot;
  em: number;
  /** From the top of the box to the baseline. */
  base: number;
  rtl: boolean;
  mark: WordsMark;
  random: () => number;
}
export interface Run {
  /** In seconds. */
  length: number;
  /** Draws the moment `t`. It may be asked for the end more than once. */
  draw: (t: number, dt: number) => void;
  /** The width of the box at `t`, if it doesn't simply glide. */
  width?: (t: number, dt: number) => number;
  /** The word itself is seen while it plays: the effect only adds to it. */
  bare?: boolean;
  /** What it has drawn stays, and the word is shown with it. */
  keep?: boolean;
}
export type Effect = (scene: Scene) => Run;

export const make = (parent: Element, name: string, text = ""): HTMLElement => {
  const el = document.createElement("span");
  el.className = name;
  if (text) el.textContent = text;
  parent.append(el);
  return el;
};

/** A copy of a whole word where it stood, in the layer. */
export function copyOf(scene: Scene, which: "from" | "to"): HTMLElement {
  const shot = scene[which];
  const el = make(scene.layer, "anwyn-words-copy", shot.text);
  el.style.width = `${String(shot.width + 0.05)}px`;
  return el;
}

const SVG = "http://www.w3.org/2000/svg";
export function svg(parent: Element, name: string, attributes: Record<string, string | number> = {}): SVGElement {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  parent.append(el);
  return el;
}
