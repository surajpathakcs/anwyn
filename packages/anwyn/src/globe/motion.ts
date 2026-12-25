// How the world turns: by a hand, by what's left of its push, towards a place, or slowly by itself. No DOM.
import { clamp } from "../internal/math";
import { wrap, type Facing } from "./sphere";

/** A hand's weight on it, how fast a push dies down, and how briskly it turns to a place, all in 1/s. */
const HOLD = 26;
const DRAG = 2.1;
const PULL = 4.2;
/** Degrees each second, by itself. */
const DRIFT = 5;
/** As far as it leans towards you. */
const LEAN = 72;
/** A push faster than this is no faster. */
const FASTEST = 420;

export interface Motion extends Facing {
  /** Moves by one frame. False once it's at rest. */
  step(dt: number, turning: boolean): boolean;
  /** Turns towards a view, the short way round, from however it's moving now. At once, if `now`. */
  to(goal: Facing, now: boolean): void;
  hold(): void;
  /** Under a hand, by some degrees. */
  move(lat: number, lng: number): void;
  /** Lets go, at some degrees each second. */
  release(lat: number, lng: number): void;
  readonly held: boolean;
  /** Where it's going, or where it is. */
  readonly goal: Facing;
}

export function createMotion(start: Facing): Motion {
  let goal: Facing | null = null;
  let held: Facing | null = null;
  let vLat = 0;
  let vLng = 0;
  const lean = (lat: number): number => clamp(lat, -LEAN, LEAN);

  const motion = {
    lat: start.lat,
    lng: start.lng,
    get held() {
      return held !== null;
    },
    get goal() {
      return goal ?? { lat: motion.lat, lng: motion.lng };
    },
    to(next: Facing, now: boolean) {
      held = null;
      if (now) {
        motion.lat = next.lat;
        motion.lng = next.lng;
        vLat = vLng = 0;
        goal = null;
      } else goal = next;
    },
    hold() {
      goal = null;
      vLat = vLng = 0;
      held = { lat: motion.lat, lng: motion.lng };
    },
    move(lat: number, lng: number) {
      if (held) held = { lat: lean(held.lat + lat), lng: held.lng + lng };
    },
    release(lat: number, lng: number) {
      held = null;
      vLat = clamp(lat, -FASTEST, FASTEST);
      vLng = clamp(lng, -FASTEST, FASTEST);
    },
    step(dt: number, turning: boolean): boolean {
      if (held) {
        const t = 1 - Math.exp(-HOLD * dt);
        // Not wrapped: a hand can turn it further than half way round before it has caught up.
        const [dLat, dLng] = [held.lat - motion.lat, held.lng - motion.lng];
        motion.lat += dLat * t;
        motion.lng += dLng * t;
        return Math.abs(dLat) + Math.abs(dLng) > 0.01;
      }
      if (goal) {
        // A spring that never swings past, solved exactly, so that a slow frame can't upset it.
        const fade = Math.exp(-PULL * dt);
        const spring = (from: number, speed: number): [number, number] => {
          const b = speed + PULL * from;
          return [(from + b * dt) * fade, (speed - PULL * b * dt) * fade];
        };
        const [lat, nLat] = spring(motion.lat - goal.lat, vLat);
        const [lng, nLng] = spring(wrap(motion.lng - goal.lng), vLng);
        [vLat, vLng] = [nLat, nLng];
        if (Math.abs(lat) + Math.abs(lng) < 0.02 && Math.abs(vLat) + Math.abs(vLng) < 0.1) {
          motion.to(goal, true);
          return false;
        }
        motion.lat = goal.lat + lat;
        motion.lng = goal.lng + lng;
        return true;
      }
      const slow = Math.exp(-DRAG * dt);
      const rest = turning ? DRIFT : 0;
      motion.lat = lean(motion.lat + (vLat * (1 - slow)) / DRAG);
      motion.lng = wrap(motion.lng + rest * dt + ((vLng - rest) * (1 - slow)) / DRAG);
      vLat *= slow;
      vLng = rest + (vLng - rest) * slow;
      if (turning) return true;
      if (Math.abs(vLat) + Math.abs(vLng) > 0.25) return true;
      vLat = vLng = 0;
      return false;
    },
  };
  return motion;
}
