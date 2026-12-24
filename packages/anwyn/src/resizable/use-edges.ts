// Pulling an edge, by hand and by key.
import { useEffect, useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { useLatest } from "../internal/ref";
import { useFollow } from "../internal/use-follow";
import { crossed, GRAB } from "./crossing";
import { edgesOf, measured, panesOf, totalOf } from "./dom";
import { hold, pull, set, type Limit } from "./sizes";
import type { Panes } from "./use-panes";

/** Within this of a size that matters, the edge holds (px). */
const REACH = 7;
const STEP = 5;
const FINE = 1;

interface Pull {
  edge: number;
  /** Where the pointer was when it all began, from the root's side (px), and how far that was from the edge. */
  from: number;
  off: number;
  /** Where it is now, in the window. */
  at: number;
  finger: boolean;
  start: number[];
  /** Where a pull that's called off goes back to. */
  home: number[];
  limits: Limit[];
  total: number;
  way: number;
  now: number[];
}

interface Edges {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>, edge: number) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>, edge: number) => void;
  onDoubleClick: (edge: number) => void;
}

/** `open` are the sizes it started with, nothing folded; `snaps` the sizes where each pane holds. */
export function useEdges(
  root: RefObject<HTMLElement | null>,
  row: boolean,
  { sizes, limits, resting, draw, rest, toggle }: Panes,
  open: readonly number[],
  snaps: readonly (readonly number[])[],
): Edges {
  const follow = useFollow();
  const pulling = useRef<Pull | null>(null);
  const lit = useRef<Element[]>([]);
  const cross = (edges: Element[]): void => {
    for (const edge of lit.current) edge.removeAttribute("data-anwyn-crossing");
    for (const edge of edges) edge.setAttribute("data-anwyn-crossing", "");
    lit.current = edges;
  };
  const wayOf = (el: HTMLElement): number => (row && getComputedStyle(el).direction === "rtl" ? -1 : 1);

  const lean = (edge: number, by: number): void => {
    if (root.current) edgesOf(root.current)[edge]?.style.setProperty("--anwyn-resize-lean", `${by}px`);
  };

  const end = (keep: boolean): void => {
    const el = root.current;
    const was = pulling.current;
    if (!el || !was) return;
    pulling.current = null;
    el.removeAttribute("data-anwyn-pulling");
    edgesOf(el)[was.edge]?.removeAttribute("data-anwyn-pulled");
    lean(was.edge, 0);
    if (keep) rest(was.now);
    else draw(was.home, true);
    // A pane that has folded can't keep the focus.
    const held = panesOf(el).findIndex((pane) => pane.contains(document.activeElement));
    if (keep && held >= 0 && was.now[held] === 0) edgesOf(el)[was.edge]?.focus({ preventScroll: true });
  };

  const sideOf = (el: Element): number => {
    const { left, top } = el.getBoundingClientRect();
    return row ? left : top;
  };
  const apply = (): void => {
    const el = root.current;
    const was = pulling.current;
    if (!el || !was) return;
    const { edge, start, total, way } = was;
    const far = (was.at - sideOf(el) - was.from) * way;
    const by = (far / total) * 100;
    const reach = (REACH / total) * 100;
    // The size that matters nearest to the hand, of the pane before the edge or the one after it.
    const before = start[edge] === 0 ? 0 : hold(start[edge] + by, snaps[edge], reach) - (start[edge] + by);
    const after = start[edge + 1] === 0 ? 0 : start[edge + 1] - by - hold(start[edge + 1] - by, snaps[edge + 1], reach);
    const held = by + (Math.abs(before) > 0 ? before : after);
    const next = pull(start, was.limits, edge, held);
    const folds = next.some((size, i) => (size === 0) !== (was.now[i] === 0));
    was.now = next;
    draw(next, folds);
    if (folds && "vibrate" in navigator && was.finger) navigator.vibrate(8);
    // It leans after the hand where it can't follow, less and less.
    const sum = (all: readonly number[]): number => all.slice(0, edge + 1).reduce((a, b) => a + b, 0);
    const over = far - ((sum(next) - sum(start)) / 100) * total;
    lean(edge, Math.sign(over) * way * Math.min(6, Math.sqrt(Math.abs(over)) * 0.7));
  };

  const move = (event: PointerEvent): void => {
    if (pulling.current) pulling.current.at = row ? event.clientX : event.clientY;
    apply();
  };
  /** The room changed under a pull: it's measured again as it began, and then pulled to where the pointer is. */
  const refit = (): void => {
    const el = root.current;
    const was = pulling.current;
    if (!el || !was) return;
    el.removeAttribute("data-anwyn-gliding");
    draw(was.start);
    was.start = measured(el, row, was.start);
    was.limits = limits();
    was.total = Math.max(1, totalOf(el, row));
    was.from = sideOf(edgesOf(el)[was.edge]) - sideOf(el) + was.off;
    apply();
  };

  const grab = (edge: number, event: PointerEvent): void => {
    const el = root.current;
    if (!el || pulling.current) return;
    const home = resting();
    // Caught while it glides, it stops where it is.
    const start = measured(el, row, sizes);
    el.removeAttribute("data-anwyn-gliding");
    draw(start);
    const at = row ? event.clientX : event.clientY;
    pulling.current = {
      edge,
      from: at - sideOf(el),
      off: at - sideOf(edgesOf(el)[edge]),
      at,
      finger: event.pointerType === "touch",
      start,
      home,
      limits: limits(),
      total: Math.max(1, totalOf(el, row)),
      way: wayOf(el),
      now: start,
    };
    el.setAttribute("data-anwyn-pulling", "");
    edgesOf(el)[edge].setAttribute("data-anwyn-pulled", "");
    follow(event.pointerId, move, () => end(true));
  };

  // An edge that crosses one of these was grabbed, or a pull is called off.
  const live = useLatest({ grab, end, refit });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onGrab = (event: Event): void => {
      const edge = event.target instanceof HTMLElement ? edgesOf(el).indexOf(event.target) : -1;
      if (edge >= 0) live.current.grab(edge, (event as CustomEvent<PointerEvent>).detail);
    };
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== "Escape" || !pulling.current) return;
      event.preventDefault();
      live.current.end(false);
    };
    el.addEventListener(GRAB, onGrab, true);
    const onRoom = (): void => live.current.refit();
    const watch = new ResizeObserver(onRoom);
    watch.observe(el);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onRoom);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", onRoom);
      el.removeEventListener(GRAB, onGrab, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [root, live]);

  return {
    onPointerDown: (event, edge) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const el = event.currentTarget;
      const others = crossed(el, event.clientX, event.clientY, event.pointerType === "touch");
      cross(others.length > 0 ? [el, ...others] : []);
      // Else an iframe under the pointer would take it.
      if ("setPointerCapture" in el) el.setPointerCapture(event.pointerId);
      for (const other of others) other.dispatchEvent(new CustomEvent(GRAB, { detail: event.nativeEvent }));
      grab(edge, event.nativeEvent);
    },
    onPointerMove: (event) => {
      if (pulling.current || event.pointerType === "touch") return;
      const others = crossed(event.currentTarget, event.clientX, event.clientY, false);
      cross(others.length > 0 ? [event.currentTarget, ...others] : []);
    },
    onPointerLeave: () => {
      if (!pulling.current) cross([]);
    },
    onKeyDown: (event, edge) => {
      const el = root.current;
      if (!el || event.ctrlKey || event.metaKey || event.altKey || pulling.current) return;
      const size = event.shiftKey ? FINE : STEP;
      const way = wayOf(el);
      const steps: Record<string, number | undefined> = {
        [row ? "ArrowRight" : "ArrowDown"]: size * way,
        [row ? "ArrowLeft" : "ArrowUp"]: -size * way,
        Home: -100,
        End: 100,
      };
      const by = steps[event.key];
      if (event.key === "Enter") {
        const bounds = limits();
        const [before, after] = [edge, edge + 1].map((i) => (bounds[i].folds ? i : -1));
        const folded = [before, after].find((i) => i >= 0 && sizes[i] === 0);
        const index = folded ?? (before >= 0 ? before : after);
        if (index < 0) return;
        event.preventDefault();
        // Held down, it would flap.
        if (!event.repeat) toggle(index);
        return;
      }
      if (by === undefined) return;
      event.preventDefault();
      rest(pull(resting(), limits(), edge, by, false), true);
    },
    onDoubleClick: (edge) => {
      const el = root.current;
      if (!el) return;
      let now = resting();
      const bounds = limits();
      // Both sides of it open again, and then the edge goes back to where it began.
      for (const i of [edge, edge + 1]) if (now[i] === 0) now = set(now, bounds, i, Math.max(bounds[i].min, open[i]));
      const sum = (all: readonly number[]): number => all.slice(0, edge + 1).reduce((a, b) => a + b, 0);
      rest(pull(now, bounds, edge, sum(open) - sum(now), false), true);
    },
  };
}
