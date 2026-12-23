// Moves the edge: the finger, the spring, the glide and the first showing. Writes one CSS variable.
import { observeInView } from "../internal/in-view";
import { createLoop } from "../internal/loop";
import { prefersReducedMotion } from "../internal/media";
import { createTrail, type Trail } from "../internal/throw";
import { coast, resting, show, spring } from "./motion";

/** A finger has to go this far sideways before it takes the edge, so a scroll leaves it alone (px). */
const SLOP = 6;
/** A finger this near the line has hold of the handle, and needs no slop (px). */
const HANDLE = 28;
/** Slower than this when let go is no throw (percent per second). */
const THROW = 20;
const INTERACTIVE = "a, button, input, select, textarea, label, summary, [contenteditable]";

export interface Held {
  pointerId: number;
  pointerType: string;
  button: number;
  clientX: number;
  clientY: number;
  timeStamp: number;
  target: EventTarget | null;
}

export interface Engine {
  down: (event: Held) => boolean;
  move: (event: Held, follow: boolean) => void;
  up: (event: Held) => void;
  /** The browser took the gesture. */
  lose: (event: Held) => void;
  /** Puts the edge back where it was before the press. */
  cancel: () => void;
  /** Sends the edge to a value from the keyboard or the app. */
  go: (value: number) => void;
  dispose: () => void;
}

interface Grip {
  id: number;
  x: number;
  y: number;
  taken: boolean;
  trail: Trail;
  before: number;
}

const percent = (value: number): number => Math.min(100, Math.max(0, value));

export function createEngine(root: HTMLElement, start: number, report: (value: number) => void): Engine {
  let at = start;
  let speed = 0;
  let to = start;
  let said = Math.round(start);
  let rate = 0;
  let offset = 0;
  let time = 0;
  let touched = false;
  let mode: "spring" | "drag" | "coast" | "show" = "spring";
  let grip: Grip | null = null;

  const write = (): void => root.style.setProperty("--anwyn-compare-at", String(Math.round(at * 100) / 100));
  const say = (value: number): void => {
    const whole = Math.round(value);
    if (whole === said) return;
    said = whole;
    report(whole);
  };

  const step = (dt: number): boolean => {
    const still = prefersReducedMotion();
    let going: boolean;
    if (mode === "drag") {
      const next = still ? { at: 0, speed: 0 } : spring({ at: offset, speed }, 0, dt);
      going = !resting(next, 0);
      offset = going ? next.at : 0;
      speed = going ? next.speed : 0;
      at = percent(to + offset);
    } else if (mode === "coast") {
      at = still ? to : to + (at - to) * Math.exp(-rate * dt);
      speed = (to - at) * rate;
      going = Math.abs(to - at) >= 0.05;
    } else if (mode === "show") {
      time += dt;
      const next = still ? null : show(to, time);
      going = next !== null;
      at = next ?? to;
    } else {
      const next = still ? { at: to, speed: 0 } : spring({ at, speed }, to, dt);
      going = !resting(next, to);
      at = next.at;
      speed = next.speed;
    }
    if (!going && mode !== "drag") {
      at = to;
      speed = 0;
    }
    write();
    return going;
  };
  const loop = createLoop({ step, target: root });
  const run = (): void => {
    if (prefersReducedMotion()) step(0);
    else loop.wake();
  };

  const spot = (clientX: number): number => {
    const box = root.getBoundingClientRect();
    if (!box.width) return at;
    const from = getComputedStyle(root).direction === "rtl" ? box.right - clientX : clientX - box.left;
    return percent((from / box.width) * 100);
  };
  const aim = (value: number): void => {
    mode = "spring";
    to = percent(value);
    run();
  };
  const drag = (clientX: number): void => {
    to = spot(clientX);
    say(to);
    run();
  };
  const take = (event: Held): void => {
    if (!grip) return;
    grip.taken = true;
    root.setPointerCapture(event.pointerId);
    root.setAttribute("data-anwyn-held", "");
    offset = at - spot(event.clientX);
    mode = "drag";
    drag(event.clientX);
  };
  const letGo = (): void => {
    grip = null;
    root.removeAttribute("data-anwyn-held");
  };

  let unwatch = (): void => {};
  let shown = false;
  unwatch = observeInView(
    root,
    (inView) => {
      if (!inView || shown) return;
      shown = true;
      unwatch();
      if (touched || prefersReducedMotion()) return;
      mode = "show";
      time = 0;
      loop.wake();
    },
    { threshold: 0.6 },
  );

  return {
    down(event) {
      const control = event.target instanceof Element ? event.target.closest(INTERACTIVE) : null;
      if (event.button !== 0 || grip) return false;
      touched = true;
      if (mode === "show") aim(at); // whatever was pressed, it shouldn't move under the hand
      if (control && root.contains(control)) return false;
      grip = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        taken: false,
        trail: createTrail(event.timeStamp),
        before: at,
      };
      const box = root.getBoundingClientRect();
      const onHandle = Math.abs(spot(event.clientX) - at) * box.width < HANDLE * 100;
      if (event.pointerType !== "touch" || onHandle) take(event);
      return true;
    },
    move(event, follow) {
      if (!grip) {
        if (!follow || event.pointerType !== "mouse") return;
        touched = true;
        const value = spot(event.clientX);
        say(value);
        aim(value);
        return;
      }
      if (event.pointerId !== grip.id) return;
      grip.trail.add(event.timeStamp, event.clientX - grip.x);
      if (grip.taken) drag(event.clientX);
      else {
        const across = Math.abs(event.clientX - grip.x);
        if (across >= SLOP && across > Math.abs(event.clientY - grip.y)) take(event);
      }
    },
    up(event) {
      if (event.pointerId !== grip?.id) return;
      if (!grip.taken) take(event); // a tap
      const { width } = root.getBoundingClientRect();
      const way = getComputedStyle(root).direction === "rtl" ? -1 : 1;
      const thrown = width ? ((grip.trail.speed(event.timeStamp) * way) / width) * 100 : 0;
      letGo();
      const finger = to;
      const glide = Math.abs(thrown) > THROW && !prefersReducedMotion() ? coast(at, finger, thrown) : null;
      if (!glide) {
        aim(finger);
        return;
      }
      mode = "coast";
      ({ to, rate } = glide);
      say(to);
      run();
    },
    lose(event) {
      if (event.pointerId !== grip?.id) return;
      const { taken } = grip;
      letGo();
      if (taken) aim(to);
    },
    cancel() {
      if (!grip) return;
      const { before } = grip;
      letGo();
      say(before);
      aim(before);
    },
    go(value) {
      const whole = Math.round(percent(value));
      // The app handing back what it was just told must not stop a drag or a glide.
      if (whole === said) return;
      said = whole;
      touched = true;
      aim(value);
    },
    dispose() {
      unwatch();
      loop.dispose();
      letGo();
    },
  };
}
