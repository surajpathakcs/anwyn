/**
 * The running dial: the clock, scrubbing by pointer and keyboard, the shadow and light on the stone, and
 * the loop that glides between times. It writes to the SVG directly and reports what changed.
 */

import { observeInView } from "../internal/in-view";
import { createLoop, type Loop } from "../internal/loop";
import { DEG, clamp, damp, lerp, smoothstep } from "../internal/math";
import { subscribeScrollFrame } from "../internal/scroll";
import { REACH, dialDay, shadowLength, shadowPath, type DialDay } from "./dial";
import { MINUTE, clock, hourText, type Formats } from "./format";
import { sunDay, sunPosition, type SunPosition } from "./sun";
import type { DayState, SundialMoment, View } from "./types";
import type { Zone } from "./zone";

/** An element that may not be mounted yet: read when drawing, not when the dial starts. */
interface Slot<T> {
  readonly current: T | null;
}

export interface DialOptions {
  root: HTMLElement;
  svg: SVGSVGElement;
  shadowGroup: Slot<SVGGElement>;
  shadowEl: Slot<SVGPathElement>;
  pinHi: Slot<SVGCircleElement>;
  veil: Slot<SVGCircleElement>;
  gradient: Slot<SVGRadialGradientElement>;
  blur: Slot<SVGFEGaussianBlurElement>;
  lat: number;
  lon: number;
  zone: Zone;
  /** The moment to hold, or null for the live time. */
  fixed: number | null;
  fmt: Formats;
  stillRef: { readonly current: boolean };
  setDayState: (state: DayState) => void;
  setView: (view: View) => void;
}

export interface Dial {
  paint(): void;
  dispose(): void;
}

/** Real browsers expose animated lengths (cx.baseVal); jsdom doesn't, so attributes are the fallback. */
const animated = (v: unknown): v is SVGAnimatedLength => typeof v === "object" && v !== null && "baseVal" in v;

/** Starts the dial on its mounted SVG: draws it now, then keeps it current until disposed. */
export function createDial({
  root,
  svg,
  shadowGroup,
  shadowEl,
  pinHi,
  veil,
  gradient,
  blur,
  lat,
  lon,
  zone,
  fixed,
  fmt,
  stillRef,
  setDayState,
  setView,
}: DialOptions): Dial {
  const pos: SunPosition = { altitude: 0, azimuth: 0 };
  const label24 = (ms: number): string => hourText(fmt.hour, zone, ms);
  const timeText = (ms: number): string => clock(fmt.time, zone, ms);

  let live = true;
  let scrubbing = false;
  let shown = fixed ?? Date.now();
  let target = shown;
  let lastPath: string | null = null;
  let lastKey = Math.floor(shown / MINUTE);
  let lastEmit = -1e9;
  let dirty = false;
  let settle = true;
  let rect: DOMRect | null = null;
  let day: DialDay = dialDay(zone, shown, lat, lon, label24);
  let timer: ReturnType<typeof setTimeout> | 0 = 0;
  let inView = true;
  let ready = false;
  let unscroll: (() => void) | null = null;

  const publishDay = (): void => {
    const next = sunDay(day.end, zone.dayEnd(day.end), lat, lon);
    setDayState({ day, nextSunrise: next.sunrise });
  };

  const paint = (): void => {
    sunPosition(shown, lat, lon, pos);
    const alt = pos.altitude;
    const az = pos.azimuth;
    const deg = alt / DEG;
    const len = alt > 0 ? shadowLength(alt) : 0;
    const g = shadowGroup.current;
    const path = shadowEl.current;
    if (g && path) {
      const d = shadowPath(alt, az);
      if (d !== lastPath) {
        path.setAttribute("d", d);
        lastPath = d;
      }
      g.style.opacity = String(smoothstep(0, 4, deg) * (1 - 0.35 * smoothstep(100, REACH, len)));
    }
    const b = blur.current;
    const sd = 0.8 + 0.01 * len;
    if (b) {
      if (typeof b.setStdDeviation === "function") b.setStdDeviation(sd, sd);
      else b.setAttribute("stdDeviation", String(sd));
    }
    const hi = pinHi.current;
    const lit = smoothstep(-4, 4, deg);
    if (hi) {
      const reach = 1.4 * Math.cos(alt);
      const cx = Math.sin(az) * reach;
      const cy = -Math.cos(az) * reach;
      const hx: unknown = hi.cx;
      const hy: unknown = hi.cy;
      if (animated(hx) && animated(hy)) {
        hx.baseVal.value = cx;
        hy.baseVal.value = cy;
      } else {
        hi.setAttribute("cx", String(cx));
        hi.setAttribute("cy", String(cy));
      }
      hi.style.opacity = String(lit);
    }
    const grad = gradient.current;
    if (grad) {
      const k = lit * Math.cos(alt);
      const gx = 0.5 + 0.1 * Math.sin(az) * k;
      const gy = 0.5 - 0.1 * Math.cos(az) * k;
      const ax: unknown = grad.cx;
      const ay: unknown = grad.cy;
      if (animated(ax) && animated(ay)) {
        ax.baseVal.value = gx;
        ay.baseVal.value = gy;
      } else {
        grad.setAttribute("cx", String(gx));
        grad.setAttribute("cy", String(gy));
      }
    }
    const v = veil.current;
    if (v) v.style.opacity = String(1 - smoothstep(-8, 0, deg));
  };

  const emit = (now: number): void => {
    lastEmit = now;
    dirty = false;
    const t = Math.round(shown);
    const moment: SundialMoment = {
      time: t,
      live: live && shown === target,
      altitude: pos.altitude / DEG,
      azimuth: pos.azimuth / DEG,
      sunrise: day.sun.sunrise,
      sunset: day.sun.sunset,
      polar: day.sun.polar,
      formatted: timeText(t),
    };
    setView({ moment, minutes: zone.minutes(t) });
  };

  const step = (dt: number, now: number): boolean => {
    shown = stillRef.current ? target : damp(shown, target, 10, dt);
    if (Math.abs(target - shown) < 500) shown = target;
    paint();
    const key = Math.floor(shown / MINUTE);
    if (key !== lastKey) {
      lastKey = key;
      dirty = true;
    }
    const moving = shown !== target;
    if (!moving && settle) {
      settle = false;
      emit(now);
    } else if (dirty && now - lastEmit >= 100) emit(now);
    return moving;
  };

  const loop: Loop = createLoop({ target: root, step });

  const kick = (): void => {
    settle = true;
    if (stillRef.current) {
      shown = target;
      step(0, lastEmit);
    } else loop.wake();
  };

  const ensureDay = (ms: number): void => {
    if (ms >= day.start && ms < day.end) return;
    day = dialDay(zone, ms, lat, lon, label24);
    publishDay();
  };

  const toLive = (): void => {
    live = true;
    target = fixed ?? Date.now();
    ensureDay(target);
    kick();
  };

  const scrubTo = (ms: number): void => {
    live = false;
    target = clamp(ms, day.start, day.end - MINUTE);
    kick();
  };

  // ---- clock
  const arm = (): void => {
    if (timer) clearTimeout(timer);
    timer = 0;
    if (fixed !== null || document.hidden || !inView) return;
    timer = setTimeout(fire, 30000 - (Date.now() % 30000));
  };
  function fire(): void {
    if (timer) clearTimeout(timer);
    timer = 0;
    if (live) toLive();
    arm();
  }
  const onVisibility = (): void => {
    if (document.hidden) {
      if (timer) clearTimeout(timer);
      timer = 0;
    } else fire();
  };
  let unobserve: (() => void) | null = null;
  if (fixed === null) {
    document.addEventListener("visibilitychange", onVisibility);
    unobserve = observeInView(
      root,
      (v) => {
        inView = v;
        if (!ready) return;
        if (v) fire();
        else {
          if (timer) clearTimeout(timer);
          timer = 0;
        }
      },
      { rootMargin: "100px" },
    );
  }

  // ---- pointer
  const readRect = (): void => {
    rect = svg.getBoundingClientRect();
  };
  const scrubAt = (clientX: number): void => {
    if (!rect) readRect();
    if (!rect || rect.width <= 0) return;
    scrubTo(lerp(day.from, day.to, clamp((clientX - rect.left) / rect.width)));
  };
  const onEnter = (): void => {
    readRect();
    unscroll?.();
    unscroll = subscribeScrollFrame(readRect);
  };
  const onLeave = (e: PointerEvent): void => {
    unscroll?.();
    unscroll = null;
    rect = null;
    if (e.pointerType === "mouse" && !scrubbing) toLive();
  };
  const onDown = (e: PointerEvent): void => {
    scrubbing = true;
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      // The pointer may already be gone; scrubbing still works without capture.
    }
    scrubAt(e.clientX);
  };
  const onMove = (e: PointerEvent): void => {
    if (e.pointerType === "mouse" || scrubbing) scrubAt(e.clientX);
  };
  const onUp = (e: PointerEvent): void => {
    scrubbing = false;
    if (e.pointerType !== "mouse") toLive();
    else if (rect && (e.clientX < rect.left || e.clientX > rect.right)) toLive();
  };
  const onCancel = (): void => {
    scrubbing = false;
    toLive();
  };

  // ---- keyboard
  const onKey = (e: KeyboardEvent): void => {
    let to: number;
    const big = e.shiftKey ? 60 : 15;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        to = target + big * MINUTE;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        to = target - big * MINUTE;
        break;
      case "PageUp":
        to = target + 180 * MINUTE;
        break;
      case "PageDown":
        to = target - 180 * MINUTE;
        break;
      case "Home":
        to = day.sun.sunrise ?? day.start;
        break;
      case "End":
        to = day.sun.sunset ?? day.end - MINUTE;
        break;
      case "Escape":
        e.preventDefault();
        toLive();
        return;
      default:
        return;
    }
    e.preventDefault();
    scrubTo(to);
  };

  svg.addEventListener("pointerenter", onEnter);
  svg.addEventListener("pointerleave", onLeave);
  svg.addEventListener("pointerdown", onDown);
  svg.addEventListener("pointermove", onMove);
  svg.addEventListener("pointerup", onUp);
  svg.addEventListener("pointercancel", onCancel);
  svg.addEventListener("keydown", onKey);
  svg.addEventListener("blur", toLive);

  sunPosition(shown, lat, lon, pos);
  publishDay();
  paint();
  emit(0);
  settle = false;
  ready = true;
  arm();

  const dispose = (): void => {
    loop.dispose();
    if (timer) clearTimeout(timer);
    if (fixed === null) document.removeEventListener("visibilitychange", onVisibility);
    unobserve?.();
    unscroll?.();
    svg.removeEventListener("pointerenter", onEnter);
    svg.removeEventListener("pointerleave", onLeave);
    svg.removeEventListener("pointerdown", onDown);
    svg.removeEventListener("pointermove", onMove);
    svg.removeEventListener("pointerup", onUp);
    svg.removeEventListener("pointercancel", onCancel);
    svg.removeEventListener("keydown", onKey);
    svg.removeEventListener("blur", toLive);
  };
  return { paint, dispose };
}
