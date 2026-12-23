// The running marquee: its own pace, drag and throw, the wheel, the page's scroll, the lean and focus. No React.
import { createLoop } from "../internal/loop";
import { clamp, damp, smoothstep } from "../internal/math";
import { subscribeScrollFrame } from "../internal/scroll";
import { createTrail, type Trail } from "../internal/throw";
import { copiesFor, wrap } from "./wrap";

/** A mouse that has gone this far is dragging, not clicking (px). */
const SLOP = 4;
/** These keep the mouse for themselves. */
const OWN = "input, textarea, select, [contenteditable]:not([contenteditable=false])";
/** The fastest a throw or a scroll can send it (px/s). */
const TOP = 3000;

export interface MarqueeOptions {
  view: HTMLElement;
  track: HTMLElement;
  /** px a second. */
  speed: number;
  upright: boolean;
  lean: boolean;
  pauseOnHover: boolean;
  /** Reduced motion: it only goes where it's taken. */
  still: boolean;
  onCopies: (copies: number) => void;
}

export interface MarqueeHandle {
  /** Stops it, or lets it go again. */
  hold: (held: boolean) => void;
  dispose: () => void;
}

export function createMarquee(options: MarqueeOptions): MarqueeHandle {
  const { view, track, upright, lean, pauseOnHover, still, onCopies } = options;
  const group = track.firstElementChild as HTMLElement;
  const pace = Math.abs(options.speed);
  let heading = options.speed < 0 ? -1 : 1;
  let sign = -1; // which way the track goes on screen as `at` grows
  let period = 0;
  let at = 0; // how far round it is
  let run = still ? 0 : 1; // 0 at rest, 1 at its own pace
  let extra = 0; // speed from a throw or the wheel
  let push = 0; // speed from the page's scroll
  let skew = 0;
  let skewSpeed = 0;
  let goal: number | null = null; // where focus wants it
  let held = false;
  let hovered = false;
  let focused = false;
  let press: { id: number; from: number; at: number; trail: Trail; speed: number; moved: number } | null = null;
  let dragged = false;
  let scrolled = window.scrollY;

  const paint = (): void => {
    const shift = sign * wrap(at, period);
    const move = upright ? `0, ${shift}px` : `${shift}px, 0`;
    track.style.transform = `translate3d(${move}, 0) skew${upright ? "Y" : "X"}(${skew.toFixed(3)}deg)`;
  };

  const resting = (): boolean => held || hovered || focused || still;

  const loop = createLoop({
    target: view,
    step: (dt) => {
      const dragging = press !== null && press.moved > 0;
      const to = resting() || press ? 0 : 1;
      run = to > run ? Math.min(to, run + dt * 2) : Math.max(to, run - dt * 2);
      let moving = false;
      if (dragging && press) {
        // A hand that has stopped is no longer fast.
        press.speed = damp(press.speed, 0, 8, dt);
        moving = Math.abs(press.speed) > 1;
      } else if (goal !== null) {
        at = still ? goal : damp(at, goal, 12, dt);
        if (Math.abs(goal - at) < 0.5) {
          at = goal;
          goal = null;
        } else moving = true;
      } else if (!press) {
        extra = damp(extra, 0, 2, dt);
        push = damp(push, 0, 3, dt);
        if (Math.abs(extra) < 1) extra = 0;
        if (Math.abs(push) < 1) push = 0;
        const own = heading * pace * smoothstep(0, 1, run);
        at = wrap(at + (own + extra + push) * dt, period);
        moving = extra !== 0 || push !== 0 || run !== to || (run > 0 && pace > 0);
      }
      const fast = dragging && press ? press.speed : extra + push;
      const tilt = lean && !still ? clamp((sign * fast) / 140, -8, 8) : 0;
      skewSpeed += (170 * (tilt - skew) - 17 * skewSpeed) * dt;
      skew = clamp(skew + skewSpeed * dt, -8, 8);
      if (Math.abs(tilt - skew) < 0.02 && Math.abs(skewSpeed) < 0.1) {
        skew = tilt;
        skewSpeed = 0;
      } else moving = true;
      paint();
      return moving;
    },
  });

  const measure = (): void => {
    sign = !upright && getComputedStyle(view).direction === "rtl" ? 1 : -1;
    period = upright ? group.offsetHeight : group.offsetWidth;
    const size = upright ? view.clientHeight : view.clientWidth;
    if (period > 0 && size > 0) onCopies(copiesFor(size, period));
    paint();
    loop.wake();
  };

  const place = (event: PointerEvent): number => (upright ? event.clientY : event.clientX);

  const onDown = (event: PointerEvent): void => {
    dragged = false;
    const own = event.target instanceof Element && event.target.closest(OWN);
    // Down a column a finger is scrolling the page, so only the mouse drags there.
    if (event.button !== 0 || own || (upright && event.pointerType === "touch")) return;
    // Caught: it stops under the hand.
    extra = push = run = 0;
    goal = null;
    press = { id: event.pointerId, from: place(event), at, trail: createTrail(event.timeStamp), speed: 0, moved: 0 };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== press?.id) return;
    const by = place(event) - press.from;
    if (!press.moved) {
      if (Math.abs(by) < SLOP) return;
      view.setAttribute("data-anwyn-dragging", "");
      // jsdom has no pointer capture.
      if ("setPointerCapture" in view) view.setPointerCapture(press.id);
    }
    press.moved = Math.max(press.moved, Math.abs(by));
    press.trail.add(event.timeStamp, sign * by);
    press.speed = clamp(press.trail.speed(event.timeStamp), -TOP, TOP);
    at = wrap(press.at + sign * by, period);
    loop.wake();
  };
  const unlisten = (): void => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  };
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId !== press?.id) return;
    unlisten();
    view.removeAttribute("data-anwyn-dragging");
    dragged = press.moved > 0;
    const thrown = dragged && !still ? clamp(press.trail.speed(event.timeStamp), -TOP, TOP) : 0;
    if (Math.abs(thrown) > 20) {
      heading = Math.sign(thrown);
      // It starts at the hand's speed and eases to its own, or to rest if something still holds it.
      run = resting() ? 0 : 1;
      extra = thrown - heading * pace * run;
    }
    press = null;
    loop.wake();
  };

  const onClick = (event: MouseEvent): void => {
    if (!dragged || event.detail === 0) return;
    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const onMouseDown = (event: MouseEvent): void => {
    // Or the drag selects text and carries pictures off.
    if (event.button === 0 && !(event.target instanceof Element && event.target.closest(OWN))) event.preventDefault();
  };
  const onDragStart = (event: Event): void => event.preventDefault();

  const onWheel = (event: WheelEvent): void => {
    const along = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
    // Up and down stays the page's.
    if (upright || !along || (!event.shiftKey && Math.abs(event.deltaY) >= Math.abs(event.deltaX))) return;
    event.preventDefault();
    const by = -sign * along * (event.deltaMode === 1 ? 16 : 1);
    at = wrap(at + by, period);
    heading = Math.sign(by);
    goal = null;
    if (!still) extra = clamp(by * 8, -600, 600);
    paint();
    loop.wake();
  };

  const onEnter = (event: PointerEvent): void => {
    if (!pauseOnHover || event.pointerType !== "mouse") return;
    hovered = true;
    loop.wake();
  };
  const onLeave = (): void => {
    hovered = false;
    loop.wake();
  };

  const onFocus = (event: FocusEvent): void => {
    const target = event.target as Element;
    if (!group.contains(target)) return;
    focused = true;
    run = extra = push = 0;
    const box = target.getBoundingClientRect();
    const all = group.getBoundingClientRect();
    const start = upright ? box.top - all.top : sign < 0 ? box.left - all.left : all.right - box.right;
    const size = upright ? box.height : box.width;
    const room = upright ? view.clientHeight : view.clientWidth;
    // Never less than 0, so it's this one that's shown and not a copy of it.
    goal = clamp(start + size / 2 - room / 2, 0, Math.max(0, period - 1));
    loop.wake();
  };
  const onBlur = (event: FocusEvent): void => {
    if (event.relatedTarget instanceof Node && group.contains(event.relatedTarget)) return;
    focused = false;
    goal = null;
    loop.wake();
  };

  const unsubscribe = subscribeScrollFrame(() => {
    const by = window.scrollY - scrolled;
    scrolled = window.scrollY;
    if (!by || still || held || focused || press) return;
    push = clamp(push + by * 2.5, -500, 500);
    loop.wake();
  });
  view.addEventListener("pointerdown", onDown);
  view.addEventListener("pointerenter", onEnter);
  view.addEventListener("pointerleave", onLeave);
  view.addEventListener("mousedown", onMouseDown);
  view.addEventListener("click", onClick, true);
  view.addEventListener("dragstart", onDragStart);
  view.addEventListener("wheel", onWheel, { passive: false });
  view.addEventListener("focusin", onFocus);
  view.addEventListener("focusout", onBlur);
  const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
  sized?.observe(view);
  sized?.observe(group);
  measure();

  return {
    hold(next) {
      held = next;
      if (held) extra = push = 0;
      loop.wake();
    },
    dispose() {
      loop.dispose();
      unsubscribe();
      unlisten();
      sized?.disconnect();
      view.removeEventListener("pointerdown", onDown);
      view.removeEventListener("pointerenter", onEnter);
      view.removeEventListener("pointerleave", onLeave);
      view.removeEventListener("mousedown", onMouseDown);
      view.removeEventListener("click", onClick, true);
      view.removeEventListener("dragstart", onDragStart);
      view.removeEventListener("wheel", onWheel);
      view.removeEventListener("focusin", onFocus);
      view.removeEventListener("focusout", onBlur);
      view.removeAttribute("data-anwyn-dragging");
      track.style.transform = "";
    },
  };
}
