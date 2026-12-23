// Draws the bars over the content while it loads, and turns them into it when it arrives.
import { prefersReducedMotion } from "../internal/media";
import { outline, type Bar } from "./bars";
import type { Before } from "./before";
import { measure, unitsOf } from "./measure";

const HOUSE = "cubic-bezier(0.2, 0.9, 0.2, 1)";
const ARRIVE = 420;
const STAGGER = 240;
const BAR_LEAVES = 260;
const TURN = 260;
/** Content that comes sooner than this after mounting was never really waited for. */
const BRIEF = 120;

export interface SkeletonHandle {
  load(delay: number, before: Before | null): void;
  arrive(before: Before | null): void;
  /** Measures again, if it's loading. */
  redraw(): void;
  dispose(): void;
}

interface Overlay {
  el: HTMLElement;
  bars: HTMLElement;
  light: HTMLElement;
  shape: string | null;
}

function div(className: string, parent?: HTMLElement): HTMLElement {
  const el = document.createElement("div");
  el.className = className;
  parent?.append(el);
  return el;
}

function createOverlay(): Overlay {
  const el = div("anwyn-skeleton-overlay");
  el.setAttribute("aria-hidden", "true");
  const bars = div("anwyn-skeleton-bars", el);
  const light = div("anwyn-skeleton-light", el);
  div("anwyn-skeleton-beam", light);
  return { el, bars, light, shape: null };
}

function drawBar({ x, y, w, h, corners }: Bar): HTMLElement {
  const el = div("anwyn-skeleton-bar");
  Object.assign(el.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${w}px`,
    height: `${h}px`,
    borderRadius: corners.map((r) => `${r}px`).join(" "),
  });
  return el;
}

export function createSkeleton(root: HTMLElement, content: HTMLElement): SkeletonHandle {
  let overlay: Overlay | null = null;
  let watch: ResizeObserver | null = null;
  let copy: HTMLElement | null = null;
  let focused: HTMLElement | null = null;
  let height: Animation | null = null;
  let arrivals: Animation[] = [];
  let briefUntil = 0;
  /** Old overlays and copies on their way out. */
  const leaving = new Set<HTMLElement>();

  const leave = (el: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions): void => {
    leaving.add(el);
    el.animate(keyframes, { fill: "both", ...options }).onfinish = () => {
      leaving.delete(el);
      el.remove();
    };
  };

  const glide = (from: number): void => {
    height?.cancel();
    height = null;
    const to = root.offsetHeight;
    if (!from || from === to || prefersReducedMotion()) return;
    height = root.animate({ height: [`${from}px`, `${to}px`] }, { duration: ARRIVE, easing: HOUSE });
  };

  const stopArriving = (): void => {
    for (const animation of arrivals) animation.cancel();
    arrivals = [];
  };

  const redraw = (): void => {
    if (!overlay) return;
    const bars = measure(content, overlay.el);
    const shape = outline(bars);
    if (shape === overlay.shape) return;
    overlay.shape = shape;
    overlay.bars.replaceChildren(...bars.map(drawBar));
    // One light behind a window cut to every bar, so it crosses them all as one.
    overlay.light.style.clipPath = shape ? `path("${shape}")` : "inset(50%)";
  };

  const load = (delay: number, before: Before | null): void => {
    stopArriving();
    briefUntil = before ? 0 : performance.now() + Math.max(BRIEF, delay);
    focused = before?.focused ?? null;
    const still = prefersReducedMotion();

    const next = createOverlay();
    overlay = next;
    root.append(next.el);
    root.setAttribute("data-anwyn-measured", "");
    height?.cancel();
    redraw();
    watch = new ResizeObserver(redraw);
    watch.observe(content);
    if ("fonts" in document)
      void document.fonts.ready.then(() => {
        if (overlay === next) redraw();
      });

    const timing = { duration: still ? 1 : TURN, delay, easing: "ease-out" };
    if (before?.copy) {
      copy = before.copy;
      root.insertBefore(copy, next.el);
      leave(copy, [{ opacity: 1 }, { opacity: 0 }], timing);
    }
    if (delay > 0 || before) next.el.animate({ opacity: [0, 1] }, { ...timing, fill: "backwards" });
    if (before) glide(before.height);
  };

  const arrive = (before: Before | null): void => {
    const old = overlay;
    if (!old) return;
    overlay = null;
    watch?.disconnect();
    watch = null;
    root.removeAttribute("data-anwyn-measured");
    if (focused?.isConnected && document.activeElement === document.body) focused.focus({ preventScroll: true });
    focused = null;

    if (prefersReducedMotion() || performance.now() < briefUntil) {
      old.el.remove();
      copy?.remove();
      return;
    }

    // A copy still waiting for its delay goes now.
    if (copy?.isConnected) {
      const { opacity } = getComputedStyle(copy);
      for (const animation of copy.getAnimations()) animation.cancel();
      leave(copy, [{ opacity }, { opacity: 0 }], { duration: BAR_LEAVES });
    }
    copy = null;

    height?.cancel();
    const { top, height: tall } = root.getBoundingClientRect();
    const wait = (y: number, of: number): number => STAGGER * Math.min(1, Math.max(0, y / (of || 1)));

    const places = unitsOf(content).map((unit) => ({ ...unit, y: unit.el.getBoundingClientRect().top - top }));
    arrivals = places.map(({ el, surface, y }) =>
      el.animate(
        [
          surface
            ? { offset: 0, color: "transparent" }
            : { offset: 0, opacity: 0, filter: "blur(6px)", translate: "0 4px" },
        ],
        { duration: ARRIVE, delay: wait(y, tall), easing: HOUSE, fill: "backwards" },
      ),
    );

    const oldTall = before?.height ?? tall;
    for (const bar of old.bars.children)
      if (bar instanceof HTMLElement)
        bar.animate({ opacity: 0 }, { duration: BAR_LEAVES, delay: wait(bar.offsetTop, oldTall), fill: "forwards" });
    old.light.animate({ opacity: 0 }, { duration: BAR_LEAVES / 2, fill: "forwards" });
    // Held at its present strength, in case it was still fading in.
    const { opacity } = getComputedStyle(old.el);
    leave(old.el, [{ opacity }, { opacity }], { duration: STAGGER + BAR_LEAVES });

    glide(before?.height ?? 0);
  };

  const dispose = (): void => {
    watch?.disconnect();
    watch = null;
    overlay?.el.remove();
    overlay = null;
    for (const el of leaving) el.remove();
    leaving.clear();
    stopArriving();
    height?.cancel();
    root.removeAttribute("data-anwyn-measured");
  };

  return { load, arrive, redraw, dispose };
}
