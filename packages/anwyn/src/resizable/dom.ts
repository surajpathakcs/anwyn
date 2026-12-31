// What the panes and edges are in the page: measuring them, and writing to them without React while one is pulled.
import { warnOnce } from "../internal/dev";
import { percent, pull, squeeze, whole, type Limit } from "./sizes";
import type { ResizableLabels, ResizablePanelProps } from "./types";

export const EDGE = "anwyn-resize-edge";
export type Spec = Pick<ResizablePanelProps, "label" | "min" | "max" | "collapsible" | "snap">;

const own = (root: HTMLElement, name: string): HTMLElement[] =>
  [...root.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.classList.contains(name));
export const panesOf = (root: HTMLElement): HTMLElement[] => own(root, "anwyn-resize-pane");
export const edgesOf = (root: HTMLElement): HTMLElement[] => own(root, EDGE);

/** How many pixels the panes share. Not their own sizes added up: too much for a small window, they stick out. */
export function totalOf(root: HTMLElement, row: boolean): number {
  const style = getComputedStyle(root);
  const [start, end] = row ? [style.paddingLeft, style.paddingRight] : [style.paddingTop, style.paddingBottom];
  const side = (el: HTMLElement): number => (row ? el.offsetWidth : el.offsetHeight);
  const inside = (row ? root.clientWidth : root.clientHeight) - (parseFloat(start) || 0) - (parseFloat(end) || 0);
  const all = (els: HTMLElement[]): number => els.reduce((sum, el) => sum + side(el), 0);
  return inside > 0 ? inside - all(edgesOf(root)) : all(panesOf(root));
}

/** The sizes as they are, which a small window may have kept from being what was asked for. */
export function measured(root: HTMLElement, row: boolean, asked: readonly number[]): number[] {
  const real = panesOf(root).map((pane) => {
    const { width, height } = pane.getBoundingClientRect();
    return pane.hasAttribute("data-anwyn-folded") ? 0 : row ? width : height;
  });
  return real.some((size) => size > 0) ? whole(real) : [...asked];
}

const LEAST = 10;

/** The limits in percent of the room there is now. */
export function limitsOf(root: HTMLElement, row: boolean, specs: readonly Spec[], sizes: readonly number[]): Limit[] {
  const total = totalOf(root, row);
  const em = parseFloat(getComputedStyle(root).fontSize) || 16;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const read = (length: number | string, fallback: number): number => {
    const found = percent(length, total, em, rem);
    if (found === null)
      warnOnce(`resizable-${length}`, `ResizablePanel: "${length}" isn't a length in px, rem, em or percent.`);
    return Math.min(100, Math.max(0, found ?? fallback));
  };
  const limits = specs.map(({ min = LEAST, max = 100, collapsible = false }) => {
    const least = read(min, LEAST);
    return { min: least, max: Math.max(least, read(max, 100)), folds: collapsible };
  });
  const scale = squeeze(limits, sizes);
  root.style.setProperty("--anwyn-resize-squeeze", String(scale));
  return limits.map((limit) => ({ ...limit, min: limit.min * scale }));
}

/** A length for the stylesheet. */
export const css = (length: number | string): string => (typeof length === "number" ? `${length}%` : length);

export interface Said {
  now: number;
  min: number;
  max: number;
  text: string;
}

/** What an edge says of itself: the size of the pane before it, and how far that can go. */
export function say(
  sizes: readonly number[],
  limits: readonly Limit[],
  edge: number,
  specs: readonly Spec[],
  labels: ResizableLabels,
): Said {
  const now = Math.round(sizes[edge]);
  const { label } = specs[edge];
  return {
    now,
    min: limits[edge].folds ? 0 : Math.min(now, Math.round(pull(sizes, limits, edge, -100, false)[edge])),
    max: Math.max(now, Math.round(pull(sizes, limits, edge, 100, false)[edge])),
    text: sizes[edge] === 0 ? labels.collapsed(label) : labels.size(label, now),
  };
}

export function write(
  root: HTMLElement,
  sizes: readonly number[],
  limits: readonly Limit[],
  specs: readonly Spec[],
  labels: ResizableLabels,
): void {
  const panes = panesOf(root);
  const edges = edgesOf(root);
  if (panes.length !== sizes.length) return;
  for (const [i, pane] of panes.entries()) {
    const folds = sizes[i] === 0;
    // What's in it keeps its width as it folds and opens, and is covered instead of squeezed.
    if (folds && !pane.hasAttribute("data-anwyn-folded") && pane.offsetWidth > 0)
      pane.style.setProperty("--anwyn-resize-kept", `${pane.offsetWidth}px`);
    pane.style.flexGrow = String(sizes[i]);
    pane.toggleAttribute("data-anwyn-folded", folds);
  }
  for (const [i, edge] of edges.entries()) {
    const { now, min, max, text } = say(sizes, limits, i, specs, labels);
    edge.setAttribute("aria-valuenow", String(now));
    edge.setAttribute("aria-valuemin", String(min));
    edge.setAttribute("aria-valuemax", String(max));
    edge.setAttribute("aria-valuetext", text);
    // At the very side, what can be grabbed lies inside.
    const start = sizes.slice(0, i + 1).every((size) => size === 0);
    const end = sizes.slice(i + 1).every((size) => size === 0);
    if (start || end) edge.setAttribute("data-anwyn-side", start ? "start" : "end");
    else edge.removeAttribute("data-anwyn-side");
  }
}
