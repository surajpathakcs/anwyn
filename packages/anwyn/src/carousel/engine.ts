// The running rail: mouse drag and throw, the spring, the marks, and which slides can be reached. No React.
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { prefersReducedMotion } from "../internal/media";
import { createTrail, type Trail } from "../internal/throw";
import { between, glide, landing, nearest, stops, type Glide } from "./settle";

/** A mouse that has gone this far sideways is dragging, not clicking (px). */
const SLOP = 4;
/** A slide less than this much in view can't be reached. Just short of half, so that one resting at half can. */
const HALF = 0.49;
/** These keep the mouse for themselves. */
const OWN = "input, textarea, select, [contenteditable]:not([contenteditable=false])";

export interface Rail {
  /** Goes to a slide. `tell` reports it to the app, when the app didn't ask for it. */
  go: (index: number, tell: boolean) => void;
  /** One slide back (-1) or on (1). At an end the button bumps instead. */
  step: (by: -1 | 1, button: Element) => void;
  dispose: () => void;
}

export interface RailOptions {
  root: HTMLElement;
  rail: HTMLElement;
  align: "start" | "center";
  start: number;
  onIndex: (index: number) => void;
}

export function createRail({ root, rail, align, start, onIndex }: RailOptions): Rail {
  const slides = [...rail.querySelectorAll<HTMLElement>(":scope > .anwyn-carousel-slide")];
  const controls = root.querySelector<HTMLElement>(":scope > .anwyn-carousel-controls");
  const marks = [...(controls?.querySelectorAll<HTMLElement>(".anwyn-carousel-mark") ?? [])];
  const back = controls?.querySelector("[data-anwyn-step='back']");
  const on = controls?.querySelector("[data-anwyn-step='on']");

  let points: number[] = slides.map(() => 0);
  let measured = false;
  let end = 0;
  let sign = 1;
  let current = clamp(start, 0, Math.max(0, slides.length - 1));
  let goal = -1; // the slide a glide is heading for
  const moving: Glide = { at: 0, speed: 0 };
  let press: { id: number; x: number; from: number; trail: Trail } | null = null;
  let dragging = false;
  let dragged = false;

  const count = (): number => (measured ? points.length : slides.length);
  const scrolled = (): number => sign * rail.scrollLeft;
  const scrollTo = (at: number): void => {
    rail.scrollLeft = sign * at;
  };
  const state = (value: "idle" | "drag" | "glide"): void => {
    root.dataset.anwynState = value;
  };

  const paint = (at: number): void => {
    for (let i = 0; i < marks.length; i++) {
      marks[i].style.setProperty("--on", Math.max(0, 1 - Math.abs(at - i)).toFixed(3));
      if (i === current) marks[i].setAttribute("aria-current", "true");
      else marks[i].removeAttribute("aria-current");
    }
    back?.setAttribute("aria-disabled", String(current <= 0));
    on?.setAttribute("aria-disabled", String(current >= count() - 1));
  };

  const take = (index: number, tell: boolean): void => {
    if (index === current) return;
    current = index;
    if (tell) onIndex(index);
  };

  const measure = (): void => {
    if (rail.clientWidth === 0) return; // hidden: wait for a size
    sign = getComputedStyle(rail).direction === "rtl" ? -1 : 1;
    end = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const box = rail.getBoundingClientRect();
    const now = scrolled();
    const all = slides.map((slide) => {
      const at = slide.getBoundingClientRect();
      const gap =
        align === "center"
          ? at.left + at.width / 2 - (box.left + box.width / 2)
          : sign > 0
            ? at.left - box.left
            : at.right - box.right;
      return clamp(now + sign * gap, 0, end);
    });
    points = all.slice(0, stops(all, end));
    measured = true;
    current = Math.min(current, points.length - 1);
    for (let i = 0; i < marks.length; i++) marks[i].hidden = i >= points.length;
    if (controls) controls.hidden = points.length < 2;
  };

  const rest = (): void => {
    goal = -1;
    moving.speed = 0;
    state("idle"); // already on a snap point, so snapping comes back without a jump
  };

  const loop = createLoop({
    target: rail,
    step: (dt) => {
      if (goal < 0) return false;
      const arrived = glide(moving, points[goal], dt);
      if (moving.at < 0 || moving.at > end) {
        moving.at = clamp(moving.at, 0, end);
        moving.speed = 0;
      }
      scrollTo(moving.at);
      paint(between(points, moving.at));
      if (arrived) rest();
      return !arrived;
    },
  });

  const go = (index: number, tell: boolean, speed?: number): void => {
    const to = clamp(Math.round(index), 0, Math.max(0, count() - 1));
    const wasGoing = goal >= 0;
    take(to, tell);
    if (!measured) {
      paint(to);
    } else if (prefersReducedMotion()) {
      rest();
      scrollTo(points[to]);
      paint(to);
    } else {
      if (!wasGoing) moving.at = scrolled();
      if (speed !== undefined) moving.speed = speed;
      else if (!wasGoing) moving.speed = 0;
      goal = to;
      state("glide");
      paint(between(points, moving.at));
      loop.wake();
    }
  };

  const halt = (): void => {
    if (goal >= 0) rest();
  };

  const onScroll = (): void => {
    if (!measured || goal >= 0) return;
    const at = scrolled();
    take(nearest(points, at), true);
    paint(between(points, at));
  };

  const onDown = (event: PointerEvent): void => {
    rail.setAttribute("data-anwyn-pointed", "");
    dragged = false;
    const caught = goal >= 0;
    goal = -1;
    moving.speed = 0;
    const own = event.target instanceof Element && event.target.closest(OWN);
    if (event.pointerType !== "mouse" || event.button !== 0 || own || !measured) {
      if (caught) rest();
      return;
    }
    press = { id: event.pointerId, x: event.clientX, from: scrolled(), trail: createTrail(event.timeStamp) };
    if (caught) state("drag");
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== press?.id) return;
    const by = -sign * (event.clientX - press.x);
    if (!dragging) {
      if (Math.abs(by) < SLOP) return;
      dragging = true;
      state("drag");
      // jsdom has no pointer capture.
      if ("setPointerCapture" in rail) rail.setPointerCapture(press.id);
    }
    press.trail.add(event.timeStamp, by);
    scrollTo(clamp(press.from + by, 0, end));
  };
  const unlisten = (): void => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  };
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId !== press?.id) return;
    unlisten();
    const speed = event.type === "pointerup" && dragging ? press.trail.speed(event.timeStamp) : 0;
    press = null;
    dragged = dragging;
    dragging = false;
    // A plain click on a resting rail leaves it alone.
    if (dragged || root.dataset.anwynState === "drag") go(landing(points, scrolled(), speed), true, speed);
  };
  const onMouseDown = (event: MouseEvent): void => {
    // Or the drag selects text and carries pictures off.
    if (event.button === 0 && !(event.target instanceof Element && event.target.closest(OWN))) event.preventDefault();
  };
  const onClick = (event: MouseEvent): void => {
    if (!dragged || event.detail === 0) return;
    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const onDrag = (event: Event): void => event.preventDefault();
  const onKey = (): void => {
    rail.removeAttribute("data-anwyn-pointed");
    halt();
  };

  rail.addEventListener("scroll", onScroll, { passive: true });
  rail.addEventListener("wheel", halt, { passive: true });
  rail.addEventListener("pointerdown", onDown);
  rail.addEventListener("mousedown", onMouseDown);
  rail.addEventListener("click", onClick, true);
  rail.addEventListener("dragstart", onDrag);
  rail.addEventListener("keydown", onKey);

  const seen =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const { target, intersectionRatio } of entries) {
              const away = intersectionRatio < HALF;
              if (away && target.contains(document.activeElement)) rail.focus({ preventScroll: true });
              target.toggleAttribute("inert", away);
            }
          },
          { root: rail, threshold: HALF },
        );
  for (const slide of slides) seen?.observe(slide);

  const sized =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          measure();
          if (!measured || goal >= 0 || press) return;
          scrollTo(points[current]);
          paint(current);
        });
  sized?.observe(rail);

  measure();
  if (current > 0) scrollTo(points[current]);
  state("idle");
  paint(current);

  return {
    go: (index, tell) => go(index, tell),
    step(by, button) {
      const to = (goal >= 0 ? goal : current) + by;
      if (to >= 0 && to < count()) go(to, true);
      else if (!prefersReducedMotion() && "animate" in Element.prototype) {
        const nudge = `${by * sign * 3}px 0`;
        button.firstElementChild?.animate([{ translate: "0 0" }, { translate: nudge }, { translate: "0 0" }], {
          duration: 240,
          easing: "cubic-bezier(0.2, 0.9, 0.2, 1)",
        });
      }
    },
    dispose() {
      loop.dispose();
      unlisten();
      seen?.disconnect();
      sized?.disconnect();
      rail.removeEventListener("scroll", onScroll);
      rail.removeEventListener("wheel", halt);
      rail.removeEventListener("pointerdown", onDown);
      rail.removeEventListener("mousedown", onMouseDown);
      rail.removeEventListener("click", onClick, true);
      rail.removeEventListener("dragstart", onDrag);
      rail.removeEventListener("keydown", onKey);
      for (const slide of slides) slide.removeAttribute("inert");
    },
  };
}
