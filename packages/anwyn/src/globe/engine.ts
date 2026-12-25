/** The running world: starts WebGL when it's first seen, and wires the hand, the sun and the frames together. */
import { observeInView } from "../internal/in-view";
import { createLoop } from "../internal/loop";
import { followHand } from "./hand";
import { createMotion } from "./motion";
import { createOverlay, type Overlay } from "./overlay";
import { createPainter } from "./painter";
import { axes, sunAt, toVec, type Facing, type Vec } from "./sphere";

export interface Parts {
  stage: HTMLElement;
  ball: HTMLElement;
  canvas: HTMLCanvasElement;
  still: SVGSVGElement;
  routes: SVGSVGElement;
  pins: HTMLElement;
  tags: HTMLElement;
}
export interface Setup extends Parts {
  start: Facing;
  /** Reduced motion: it goes straight to where it's going. */
  calm: boolean;
  sun: "now" | number | false;
  turn: boolean;
  onPress: (place: number) => void;
  /** The sun has moved. Null when it lights nothing in particular. */
  onSun: (sun: Vec | null) => void;
  /** It has come to rest. */
  onFacing: (facing: Facing) => void;
}
export interface World {
  places: Overlay["places"];
  colours(): void;
  to(facing: Facing): void;
  by(lat: number, lng: number): void;
  light(sun: Setup["sun"]): void;
  /** Starts or stops it turning by itself. */
  turn(on: boolean): void;
  dispose(): void;
}

export function runGlobe(o: Setup): World {
  const { stage, calm } = o;
  const motion = createMotion(o.start);
  let turning = o.turn && !calm;
  let sun: Vec | null = null;
  let lit = o.sun;
  let near = false;
  let moving = false;
  let clock = 0;

  const wake = (): void => loop.wake();
  const overlay = createOverlay(o.tags, o.pins, o.routes, wake);

  const painter = createPainter(o, wake);

  const step = (dt: number): boolean => {
    const radius = painter.radius();
    if (!radius) return false;
    const drew = overlay.step(dt);
    const moves = motion.step(dt, turning);
    const view = axes(motion);
    const waits = painter.draw(view, sun, moves || moving, dt);
    overlay.draw({ view, sun, radius });
    if (moving && !moves) o.onFacing(motion);
    moving = moves;
    return moves || drew || waits;
  };
  const loop = createLoop({ target: stage, step });

  const tick = (): void => {
    clearTimeout(clock);
    const at = lit === "now" ? Date.now() : lit;
    if (at === false) sun = null;
    else {
      const { lat, lng } = sunAt(at);
      sun = toVec(lat, lng);
    }
    o.onSun(sun);
    wake();
    // It moves a quarter of a degree in a minute.
    if (lit === "now" && near && !document.hidden) clock = window.setTimeout(tick, 60_000);
  };
  tick();
  document.addEventListener("visibilitychange", tick);
  const unseeNear = observeInView(stage, (seen) => {
    near = seen;
    if (seen) tick();
    else clearTimeout(clock);
  });
  const unsee = observeInView(
    stage,
    (seen) => {
      if (!seen) return;
      overlay.start(calm);
      wake();
    },
    { threshold: 0.3 },
  );

  const letGo = followHand(o, {
    radius: () => painter.radius(),
    hit: (x, y) => overlay.hit(x, y),
    hold() {
      turning = false;
      motion.hold();
    },
    move(lat, lng) {
      motion.move(lat, lng);
      wake();
    },
    release(lat, lng) {
      motion.release(calm ? 0 : lat, calm ? 0 : lng);
      moving = true;
      wake();
    },
    press: o.onPress,
  });

  return {
    places(...args) {
      overlay.places(...args);
      wake();
    },
    colours() {
      painter.colours();
    },
    to(facing) {
      turning = false;
      motion.to(facing, calm);
      moving = true;
      wake();
    },
    by(lat, lng) {
      const { goal } = motion;
      this.to({ lat: Math.max(-72, Math.min(72, goal.lat + lat)), lng: goal.lng + lng });
    },
    light(next) {
      lit = next;
      tick();
    },
    turn(on) {
      turning = on && !calm;
      if (turning) wake();
    },
    dispose() {
      loop.dispose();
      clearTimeout(clock);
      document.removeEventListener("visibilitychange", tick);
      unseeNear();
      unsee();
      letGo();
      overlay.dispose();
      painter.dispose();
    },
  };
}
