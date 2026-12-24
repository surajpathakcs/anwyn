// Measures the stops, decides whether the page's scroll carries them, and draws where they are. No React.
import { observeInView } from "../internal/in-view";
import { clamp, lerp } from "../internal/math";
import { subscribeScrollFrame } from "../internal/scroll";
import { across, canTravel, drift, kept } from "./travel";

export interface RunOptions {
  /** An ordinary scroller: reduced motion, touch or a narrow window. */
  still: boolean;
  pace: number;
}

export interface Run {
  readonly view: HTMLElement;
  /** True while the page's scroll moves the stops. */
  travels: () => boolean;
  /** 1, or -1 from right to left. */
  sign: () => number;
  /** How far across we are. */
  at: () => number;
  distance: () => number;
  /** Where each stop starts along the track. */
  starts: () => readonly number[];
  pad: () => number;
  /** Where a thing inside a stop starts along the track. */
  startOf: (el: Element) => number;
  go: (x: number, smooth: boolean) => void;
  dispose: () => void;
}

const hasTimelines = (): boolean =>
  typeof CSS !== "undefined" &&
  CSS.supports("animation-timeline", "view()") &&
  CSS.supports("view-timeline-name", "--a");

export function createRun(root: HTMLElement, { still, pace }: RunOptions): Run | null {
  const stage = root.querySelector<HTMLElement>(":scope > .anwyn-sideways-stage");
  const view = stage?.querySelector<HTMLElement>(":scope > .anwyn-sideways-view");
  const track = view?.querySelector<HTMLElement>(":scope > .anwyn-sideways-track");
  if (!stage || !view || !track) return null;
  const stops = [...track.children] as HTMLElement[];
  const fill = stage.querySelector<HTMLElement>(":scope > .anwyn-sideways-progress > span");
  const pictures = [...track.querySelectorAll<HTMLElement>("[data-anwyn-drift]")];
  const driver = hasTimelines() ? "css" : "js";

  let travel = false;
  let sign = 1;
  let distance = 0;
  let pad = 0;
  let starts: number[] = [];
  let shifts: [number, number][] = [];
  let top = 0;

  const startOf = (el: Element): number => {
    const box = el.getBoundingClientRect();
    const whole = track.getBoundingClientRect();
    return sign > 0 ? box.left - whole.left : whole.right - box.right;
  };
  const at = (): number =>
    travel ? across(root.getBoundingClientRect().top, distance, pace) : Math.abs(view.scrollLeft);

  const clearDrawing = (): void => {
    track.style.removeProperty("translate");
    fill?.style.removeProperty("scale");
    for (const picture of pictures) picture.style.removeProperty("translate");
  };

  /** By script: the track while travelling without CSS timelines, and the hairline of an ordinary scroller. */
  const paint = (x: number): void => {
    const done = distance > 0 ? clamp(x / distance) : 0;
    if (fill) fill.style.scale = `${done.toFixed(4)} 1`;
    if (!travel) return;
    track.style.translate = `${(-sign * x).toFixed(2)}px 0`;
    for (let i = 0; i < pictures.length; i++) {
      pictures[i].style.translate = `${(sign * lerp(shifts[i][0], shifts[i][1], done)).toFixed(2)}px 0`;
    }
  };

  const go = (x: number, smooth: boolean): void => {
    const behavior = smooth ? "smooth" : "instant";
    if (travel) window.scrollTo({ top: window.scrollY + root.getBoundingClientRect().top + x / pace, behavior });
    else view.scrollTo({ left: sign * x, behavior });
  };

  /** What the stage holds, top to bottom. */
  const stageHeight = (): number => {
    const parts = [...stage.children] as HTMLElement[];
    const between = parseFloat(getComputedStyle(stage).rowGap) || 0;
    return parts.reduce((sum, part) => sum + part.offsetHeight, between * (parts.length - 1));
  };

  const measure = (): void => {
    if (view.clientWidth === 0) return; // hidden: wait for a size
    const before = starts;
    const inside = travel ? at() : 0;
    const wasInside = inside > 0 && inside < distance;
    const scrolled = travel ? 0 : view.scrollLeft;

    // Measured in the travelling layout, so the answer doesn't depend on the last one.
    root.setAttribute("data-anwyn-state", still ? "scroll" : driver);
    sign = getComputedStyle(view).direction === "rtl" ? -1 : 1;
    distance = Math.max(0, track.offsetWidth - view.clientWidth);
    travel = !still && canTravel(distance, stageHeight(), document.documentElement.clientHeight || window.innerHeight);
    if (!travel) {
      root.setAttribute("data-anwyn-state", "scroll");
      distance = Math.max(0, track.offsetWidth - view.clientWidth);
      view.scrollLeft = scrolled;
    }
    pad = parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
    starts = stops.map(startOf);
    shifts = pictures.map((picture) => {
      // Its frame, not itself: the picture is the thing that moves.
      const frame = picture.parentElement ?? picture;
      const width = picture.offsetWidth;
      return drift(startOf(frame) + frame.offsetWidth / 2, width, view.clientWidth, distance);
    });
    root.toggleAttribute("data-anwyn-fits", distance <= 1);

    clearDrawing();
    if (travel) {
      root.style.setProperty("--anwyn-sideways-run", `${distance / pace}px`);
      root.style.setProperty("--anwyn-sideways-distance", `${distance}px`);
      pictures.forEach((picture, i) => {
        picture.style.setProperty("--anwyn-sideways-from", `${sign * shifts[i][0]}px`);
        picture.style.setProperty("--anwyn-sideways-to", `${sign * shifts[i][1]}px`);
      });
      const next = wasInside ? kept(before, starts, inside, distance) : inside;
      if (Math.abs(next - inside) > 0.5) go(next, false);
    }
    if (!travel || driver === "js") paint(at());
  };

  const sizes = new ResizeObserver(measure);
  sizes.observe(view);
  sizes.observe(track);
  for (const part of stage.children) if (part !== view) sizes.observe(part);
  window.addEventListener("resize", measure);
  measure();

  const onScroll = (): void => {
    if (!travel) paint(Math.abs(view.scrollLeft));
  };
  view.addEventListener("scroll", onScroll, { passive: true });

  let unsubscribe: (() => void) | null = null;
  const unwatch =
    !still && driver === "js"
      ? observeInView(
          root,
          (inView) => {
            if (inView) {
              unsubscribe ??= subscribeScrollFrame(
                () => (top = root.getBoundingClientRect().top),
                () => {
                  if (travel) paint(across(top, distance, pace));
                },
              );
            } else {
              unsubscribe?.();
              unsubscribe = null;
            }
          },
          { rootMargin: "100px" },
        )
      : null;

  return {
    view,
    travels: () => travel,
    sign: () => sign,
    at,
    distance: () => distance,
    starts: () => starts,
    pad: () => pad,
    startOf,
    go,
    dispose() {
      sizes.disconnect();
      window.removeEventListener("resize", measure);
      view.removeEventListener("scroll", onScroll);
      unwatch?.();
      unsubscribe?.();
      clearDrawing();
      root.removeAttribute("data-anwyn-state");
      root.removeAttribute("data-anwyn-fits");
      root.style.removeProperty("--anwyn-sideways-run");
      root.style.removeProperty("--anwyn-sideways-distance");
      for (const picture of pictures) {
        picture.style.removeProperty("--anwyn-sideways-from");
        picture.style.removeProperty("--anwyn-sideways-to");
      }
    },
  };
}
