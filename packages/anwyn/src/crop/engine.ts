// The photo's state and how it moves, is drawn and measured. Hands and keys ask it for things. No React.

import type { Size } from "../internal/box";
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { prefersReducedMotion } from "../internal/media";
import { hold, reach, zoomAt, REST, type Point, type View } from "../internal/view";
import { areaOf, between, cover, pictureSize, placeOf, quarter, quarterTurn, shotOf, type Shot } from "./area";
import { createHands } from "./hands";
import { createKeys } from "./keys";
import { ease, glide } from "./motion";
import type { CropArea } from "./types";

/** How long a turn or a zoom takes to get there (s). */
const TWEEN = 0.38;
/** The thirds stay this long after the photo rests (ms). */
const LINGER = 300;

export interface Engine {
  /** Starts afresh with this photo. */
  load: (img: HTMLImageElement) => void;
  /** Lets go of the photo. */
  unload: () => void;
  zoomTo: (scale: number) => void;
  turn: () => void;
  /** Comes to rest at once and says what is in the frame. Null before there is anything to say. */
  area: () => CropArea | null;
  dispose: () => void;
}

export interface EngineOptions {
  stage: HTMLElement;
  frame: HTMLElement;
  maxZoom: () => number;
  onZoom: (scale: number) => void;
}

export function createEngine({ stage, frame, maxZoom, onZoom }: EngineOptions): Engine {
  let img: HTMLImageElement | null = null;
  let natural: Size = { width: 0, height: 0 };
  let pane: Size = { width: 0, height: 0 };
  let view: View = REST;
  let turns = 0;

  let speed: Point = { x: 0, y: 0 };
  let tween: { from: Shot; to: Shot; t: number } | null = null;
  let gliding = false;

  let linger: ReturnType<typeof setTimeout> | undefined;

  const ready = (): boolean => !!img && pane.width > 0 && pane.height > 0;
  const picture = (): Size => pictureSize(natural, quarter(turns), pane);
  const limits = (scale: number): Point => reach(picture(), pane, scale);
  const held = (next: View): View => hold(next, picture(), pane, maxZoom());
  const shot = (): Shot => shotOf(view, turns, natural, pane);
  const drawn = (): Shot => {
    if (!tween) return shot();
    return between(tween.from, tween.to, ease(tween.t));
  };

  const draw = (): void => {
    if (!img || !ready()) return;
    const now = drawn();
    const { x, y } = placeOf(now);
    // Laid out as it covers the frame unturned, and scaled from there.
    const base = cover(natural, 0, pane);
    img.style.width = `${String(natural.width * base)}px`;
    img.style.height = `${String(natural.height * base)}px`;
    img.style.transform = `translate(${String(x)}px, ${String(y)}px) rotate(${String(now.angle)}deg) scale(${String(now.size / base)}) translate(-50%, -50%)`;
    onZoom(clamp(view.scale, 1, maxZoom()));
  };

  const letGo = (): void => {
    clearTimeout(linger);
    linger = undefined;
    stage.removeAttribute("data-anwyn-held");
  };
  /** Called once nothing is going on. */
  const rest = (): void => {
    if (hands.holding() || gliding || tween || !stage.hasAttribute("data-anwyn-held")) return;
    clearTimeout(linger);
    linger = setTimeout(letGo, LINGER);
  };
  const hand = (): void => {
    clearTimeout(linger);
    stage.setAttribute("data-anwyn-held", "");
  };

  const step = (dt: number): boolean => {
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / TWEEN);
      if (tween.t === 1) tween = null;
    } else if (gliding) {
      const limit = limits(view.scale);
      const x = glide({ at: view.x, speed: speed.x }, limit.x, dt);
      const y = glide({ at: view.y, speed: speed.y }, limit.y, dt);
      view = { scale: view.scale, x: x.at, y: y.at };
      speed = { x: x.speed, y: y.speed };
      gliding = x.speed !== 0 || y.speed !== 0 || Math.abs(x.at) > limit.x || Math.abs(y.at) > limit.y;
    }
    draw();
    if (tween || gliding) return true;
    rest();
    return false;
  };
  const loop = createLoop({ step, target: stage });

  /** Stops whatever moves by itself, leaving the photo where it is. A turn goes straight to its end. */
  const stop = (): void => {
    if (tween && tween.from.angle === tween.to.angle) {
      const now = drawn();
      const { x, y } = placeOf(now);
      view = { scale: now.size / cover(natural, quarter(turns), pane), x, y };
    }
    tween = null;
    gliding = false;
    speed = { x: 0, y: 0 };
  };

  /** Goes to where `view` already says, from where the photo is drawn now. */
  const travel = (start: Shot): void => {
    if (prefersReducedMotion()) {
      tween = null;
      draw();
      rest();
      return;
    }
    tween = { from: start, to: shot(), t: 0 };
    draw();
    loop.wake();
  };

  /** Comes to rest at once, inside the edges. */
  const settle = (): void => {
    stop();
    view = held(view);
    draw();
  };

  const zoom = (at: Point, scale: number): void => {
    stop();
    view = zoomAt(view, at, scale, picture(), pane, maxZoom());
    draw();
  };

  const turn = (): void => {
    if (!ready()) return;
    hand();
    gliding = false;
    const start = drawn();
    tween = null;
    const next = quarterTurn(held(view), natural, quarter(turns), pane);
    turns += 1;
    view = held(next);
    travel(start);
  };

  /** Twice as close there, or back out. */
  const tapZoom = (at: Point): void => {
    const start = drawn();
    view = zoomAt(view, at, view.scale > 1.01 ? 1 : 2, picture(), pane, maxZoom());
    hand();
    travel(start);
  };

  /** Brings a zoom stretched past either end back, about `at`. False if there was nothing to bring back. */
  const unstretch = (at: Point): boolean => {
    if (view.scale >= 1 && view.scale <= maxZoom()) return false;
    const start = drawn();
    view = zoomAt(view, at, view.scale, picture(), pane, maxZoom());
    travel(start);
    return true;
  };

  /** Sends a photo left past an edge back inside it, unless it's already on its way somewhere. */
  const goBack = (): void => {
    if (tween) return;
    if (prefersReducedMotion()) settle();
    else {
      gliding = true;
      loop.wake();
    }
  };

  /** Lets it go at this speed (px/s). */
  const fling = (by: Point): void => {
    speed = by;
    goBack();
  };

  /** Moves it by parts of the frame, stopping at the edges. */
  const nudge = (x: number, y: number): void => {
    settle();
    view = held({ scale: view.scale, x: view.x + x * pane.width, y: view.y + y * pane.height });
    draw();
  };

  const recentre = (): void => {
    stop();
    view = REST;
    draw();
  };

  const measure = (): void => {
    const next = { width: frame.offsetWidth, height: frame.offsetHeight };
    // Hidden for a while: what it was is kept for when it shows again.
    if (next.width === 0 || next.height === 0) return;
    if (next.width === pane.width && next.height === pane.height) return;
    if (ready()) {
      stop();
      // The same part of the photo stays in the frame.
      const by = next.width / pane.width;
      view = { scale: view.scale, x: view.x * by, y: view.y * by };
    }
    pane = next;
    if (ready()) view = held(view);
    draw();
  };
  const sized = new ResizeObserver(measure);
  sized.observe(frame);

  const hands = createHands(stage, {
    ready,
    view: () => view,
    move: (next) => {
      view = next;
      draw();
    },
    limits,
    maxZoom,
    stop: () => {
      stop();
      draw();
    },
    zoom,
    tapZoom,
    unstretch,
    fling,
    goBack,
    hand,
    rest,
  });
  const offKeys = createKeys(stage, { ready, view: () => view, zoom, nudge, recentre, turn, hand, rest });

  const reset = (): void => {
    stop();
    hands.forget();
    letGo();
    view = REST;
    turns = 0;
  };

  return {
    load(next) {
      reset();
      img = next;
      natural = { width: next.naturalWidth, height: next.naturalHeight };
      measure();
      draw();
    },
    unload() {
      reset();
      img = null;
      onZoom(1);
    },
    zoomTo(scale) {
      if (!ready()) return;
      hand();
      zoom({ x: 0, y: 0 }, scale);
      rest();
    },
    turn,
    area() {
      if (!ready()) return null;
      settle();
      rest();
      return areaOf(natural, quarter(turns), pane, view);
    },
    dispose() {
      loop.dispose();
      sized.disconnect();
      clearTimeout(linger);
      hands.dispose();
      offKeys();
    },
  };
}
