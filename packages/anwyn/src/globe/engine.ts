/** The running world: starts WebGL when it's first seen, and wires the hand, the sun and the frames together. */
import { observeInView } from "../internal/in-view";
import { createLoop } from "../internal/loop";
import { followHand } from "./hand";
import { createMotion } from "./motion";
import { createOverlay, type Overlay } from "./overlay";
import { createPainter, type Canvases } from "./painter";
import { axes, sunAt, toVec, wrap, type Facing, type Vec } from "./sphere";

export interface Parts extends Canvases {
  ball: HTMLElement;
  routes: SVGSVGElement;
  pins: HTMLElement;
  tags: HTMLElement;
}
export interface Setup extends Parts {
  start: Facing;
  sun: "now" | number | false;
  turn: boolean;
  onPress: (place: number) => void;
  /** The sun has moved. Null when it lights nothing in particular. */
  onSun: (sun: Vec | null) => void;
  /** Where it's going as soon as that's known, or where it has come to rest. Between 180 west and 180 east. */
  onFacing: (facing: Facing) => void;
}
export interface World {
  places: Overlay["places"];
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
  const say = ({ lat, lng }: Facing): void => o.onFacing({ lat, lng: wrap(lng) });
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
    if (moving && !moves) say(motion);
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
  // A little before it's seen, so that there's less to wait for.
  const unseeSoon = observeInView(stage, (soon) => soon && painter.load(), { rootMargin: "600px" });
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
    to(facing) {
      turning = false;
      motion.to(facing, calm);
      say(motion.goal);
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
      // Whoever stopped it may want to know where: it hasn't said while it turned.
      if (turning && !on) say(motion);
      turning = on && !calm;
      if (turning) wake();
    },
    dispose() {
      loop.dispose();
      clearTimeout(clock);
      document.removeEventListener("visibilitychange", tick);
      unseeNear();
      unseeSoon();
      unsee();
      letGo();
      overlay.dispose();
      painter.dispose();
    },
  };
}
