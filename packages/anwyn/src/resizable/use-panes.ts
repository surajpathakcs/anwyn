// The sizes the panes have at rest: what they start with, what's remembered, and folding from outside.
import { useEffect, useRef, useState, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { limitsOf, measured, panesOf, write } from "./dom";
import { join, parse, set, type Limit } from "./sizes";
import type { ResizableLabels, ResizablePanelProps } from "./types";

/** How long a pane takes to fold, open or step (ms). As in the stylesheet. */
const GLIDE = 260;
const KEY = "anwyn-resizable:";

/** Its prop decides. Without one, a pane that starts at 0 starts folded. */
const startsFolded = ({ collapsed, collapsible = false, defaultSize }: ResizablePanelProps): boolean =>
  collapsed ?? (collapsible && defaultSize === 0);
const wish = ({ defaultSize }: ResizablePanelProps): number | undefined =>
  defaultSize === 0 ? undefined : defaultSize;

/** Good enough before anything can be measured: a length counts as nothing. */
export const guess = (panes: readonly ResizablePanelProps[]): Limit[] =>
  panes.map(({ min = 10, max = 100, collapsible = false }) => ({
    min: typeof min === "number" ? min : 0,
    max: typeof max === "number" ? max : 100,
    folds: collapsible,
  }));

/** The sizes without anything folded, and then as they start. */
export function starting(panes: readonly ResizablePanelProps[]): { open: number[]; sizes: number[] } {
  const open = join(
    panes.map(() => undefined),
    panes.map(wish),
  );
  const sizes = panes.reduce((now, pane, i) => (startsFolded(pane) ? set(now, guess(panes), i, 0) : now), open);
  return { open, sizes };
}

export interface Panes {
  sizes: number[];
  limits: () => Limit[];
  /** The sizes as they are, or while they glide, where they're going. */
  resting: () => number[];
  /** Puts the panes at these sizes without telling React, for while an edge is pulled. */
  draw: (sizes: readonly number[], glide?: boolean) => void;
  /** They have come to rest at these sizes. */
  rest: (sizes: readonly number[], glide?: boolean) => void;
  /** Folds a pane, or opens it to the size it had. */
  toggle: (index: number) => void;
}

export function usePanes(
  root: RefObject<HTMLElement | null>,
  row: boolean,
  keys: readonly string[],
  panes: readonly ResizablePanelProps[],
  labels: ResizableLabels,
  remember: string | undefined,
  onLayout: ((sizes: number[]) => void) | undefined,
): Panes {
  const [kept, setKept] = useState<Readonly<Record<string, number>> | null>(null);
  const start = starting(panes);
  const sizes = kept
    ? join(
        keys.map((key) => kept[key] as number | undefined),
        start.open,
      )
    : start.sizes;
  const opened = useRef<Record<string, number>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useLatest({ keys, panes, labels, sizes, onLayout, remember });

  const limits = (): Limit[] => (root.current ? limitsOf(root.current, row, panes, sizes) : guess(panes));
  const draw = (next: readonly number[], glide = false): void => {
    const el = root.current;
    if (!el) return;
    if (glide) {
      el.setAttribute("data-anwyn-gliding", "");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        el.removeAttribute("data-anwyn-gliding");
        for (const pane of panesOf(el))
          if (!pane.hasAttribute("data-anwyn-folded")) pane.style.removeProperty("--anwyn-resize-kept");
      }, GLIDE);
    }
    write(el, next, limitsOf(el, row, panes, next), panes, labels);
  };
  const rest = (next: readonly number[], glide = false): void => {
    draw(next, glide);
    const now = latest.current;
    const same = next.every((size, i) => Math.abs(size - now.sizes[i]) < 0.001);
    if (same) return;
    for (const [i, key] of now.keys.entries()) if (now.sizes[i] > 0) opened.current[key] = now.sizes[i];
    setKept(Object.fromEntries(now.keys.map((key, i) => [key, next[i]])));
    for (const [i, pane] of now.panes.entries())
      if ((next[i] === 0) !== (now.sizes[i] === 0)) pane.onCollapsedChange?.(next[i] === 0);
    const tidy = next.map((size) => Math.round(size * 100) / 100);
    now.onLayout?.(tidy);
    if (now.remember === undefined) return;
    try {
      localStorage.setItem(KEY + now.remember, JSON.stringify(tidy));
    } catch {
      // Full or forbidden: they last as long as the page.
    }
  };
  const resting = (): number[] => {
    const el = root.current;
    return !el || el.hasAttribute("data-anwyn-gliding") ? [...sizes] : measured(el, row, sizes);
  };
  const toggle = (index: number): void => {
    if (!root.current) return;
    const now = resting();
    const folded = now[index] === 0;
    const bounds = limits();
    const least = bounds[index].min;
    const back = Math.max(least, opened.current[keys[index]] ?? start.open[index]);
    const next = set(now, bounds, index, folded ? back : 0);
    // With no room for the size it had, its smallest.
    rest(folded && next[index] === 0 ? set(now, bounds, index, least) : next, true);
  };

  // Remembered sizes, before anything is drawn.
  const live = useLatest({ rest, toggle });
  const name = remember === undefined ? null : KEY + remember;
  useIsoLayoutEffect(() => {
    if (name === null) return;
    let found: number[] | null = null;
    try {
      found = parse(localStorage.getItem(name), latest.current.keys.length);
    } catch {
      // Not allowed to look.
    }
    if (found?.every((size, i) => size > 0 || latest.current.panes[i].collapsible)) live.current.rest(found);
  }, [name, latest, live]);

  // Every change of the sizes React knows of, and of the room there is.
  const drawn = sizes.join();
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const look = (): void => {
      const { panes: specs, sizes: at, labels: words } = latest.current;
      write(el, at, limitsOf(el, row, specs, at), specs, words);
    };
    look();
    const watch = new ResizeObserver(() => {
      if (!el.hasAttribute("data-anwyn-pulling")) look();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [root, row, drawn, latest]);

  // Folded or opened from outside.
  const wanted = panes.map(({ collapsed }) => (collapsed === undefined ? "" : collapsed ? "1" : "0")).join();
  useIsoLayoutEffect(() => {
    const { panes: specs, sizes: at } = latest.current;
    const wrong = specs.findIndex(({ collapsed }, i) => collapsed !== undefined && collapsed !== (at[i] === 0));
    if (wrong >= 0) live.current.toggle(wrong);
  }, [wanted, drawn, latest, live]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { sizes, limits, resting, draw, rest, toggle };
}
