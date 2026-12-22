"use client";

import { useEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { observeInView } from "../internal/in-view";
import { createLoop, type Loop } from "../internal/loop";
import { DEG, clamp, damp, lerp, smoothstep } from "../internal/math";
import { useReducedMotion, type Theme } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { subscribeScrollFrame } from "../internal/scroll";
import { REACH, compass, dialDay, shadowLength, shadowPath, type DialDay, CARDINALS, SCALE_LABELS, SCALE_MARKS } from "./dial";
import { sunDay, sunPosition, type SunPosition } from "./sun";
import { makeZone, type Zone } from "./zone";

/** What the dial shows at one moment. */
export interface SundialMoment {
  /** The moment shown, in ms since 1970 (UTC). */
  time: number;
  /** True when it's the live time (or the `time` prop), false while scrubbing. */
  live: boolean;
  /** The sun's height above the horizon, in degrees (negative below). */
  altitude: number;
  /** The sun's compass direction, in degrees clockwise from north. */
  azimuth: number;
  /** Today's sunrise and sunset in the place, ms, or null when they don't happen today. */
  sunrise: number | null;
  sunset: number | null;
  /** "day" or "night" when the sun stays up or down all day (polar), otherwise null. */
  polar: "day" | "night" | null;
  /** The time as shown, formatted for `locale` in the place's time zone (for example "3:42 PM"). */
  formatted: string;
}

export interface SundialProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  /** Latitude of the place, in degrees, −90 (south) to 90 (north). */
  latitude: number;
  /** Longitude of the place, in degrees, −180 (west) to 180 (east). */
  longitude: number;
  /** The place's IANA time zone, such as "Asia/Kathmandu". Hours on the dial and the caption use it. */
  timeZone: string;
  /** The place's name, used in the caption and the accessible name. */
  place: string;
  /** Show this moment instead of the live time (ms since 1970, or a Date). Default: the live time. */
  time?: number | Date;
  /** Language and region for times, such as "en-GB". Default: the visitor's. */
  locale?: string;
  /** 12 or 24 hour times. Default: the locale's. */
  hourCycle?: "h12" | "h23";
  /** The line under the dial. true: the built-in one; false: none; or a function that gets the moment. Default true. */
  caption?: boolean | ((moment: SundialMoment) => ReactNode);
  /** Which palette the stone uses. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Accessible name of the dial. Default `Sundial for ${place}`. */
  label?: string;
}

interface Formats {
  time: Intl.DateTimeFormat;
  hour: Intl.DateTimeFormat;
}

interface View {
  moment: SundialMoment;
  /** Minutes after local midnight of the shown time. */
  minutes: number;
}

interface DayState {
  day: DialDay;
  /** The next local day's sunrise, for the night caption. */
  nextSunrise: number | null;
}

const NBSP = "\u00a0";
const MINUTE = 60000;

function makeFormats(locale: string | undefined, hourCycle: "h12" | "h23" | undefined): Formats {
  const build = (loc: string | undefined): Formats => ({
    time: new Intl.DateTimeFormat(loc, { hour: "numeric", minute: "2-digit", hourCycle, timeZone: "UTC" }),
    hour: new Intl.DateTimeFormat(loc, { hour: "numeric", hourCycle, timeZone: "UTC" }),
  });
  try {
    return build(locale);
  } catch {
    warnOnce("sundial-locale", `Sundial: unknown locale "${String(locale)}"; using the default locale.`);
    return build(undefined);
  }
}

const clock = (f: Intl.DateTimeFormat, zone: Zone, ms: number): string => f.format(ms + zone.offset(ms) * MINUTE);

function hourText(f: Intl.DateTimeFormat, zone: Zone, ms: number): string {
  const local = ms + zone.offset(ms) * MINUTE;
  for (const part of f.formatToParts(local)) if (part.type === "hour") return part.value;
  return f.format(local);
}

/** The screen reader sentence for a moment (spec §9). */
function valueText(m: SundialMoment, time: (ms: number) => string): string {
  const deg = Math.round(m.altitude);
  const up = m.altitude > 0;
  if (m.polar === "night") return `${m.formatted}. The sun stays down all day today.`;
  if (m.polar === "day") return `${m.formatted}. The sun stays up all day today; it's ${deg}° up, in the ${compass(m.azimuth)}.`;
  if (up) return `${m.formatted}. The sun is ${deg}° up, in the ${compass(m.azimuth)}.`;
  if (m.sunrise !== null && m.time < m.sunrise) return `${m.formatted}. The sun is down; it rises at ${time(m.sunrise)}.`;
  if (m.sunset !== null && m.time >= m.sunset) return `${m.formatted}. The sun is down; it set at ${time(m.sunset)}.`;
  return `${m.formatted}. The sun is down.`;
}

function defaultCaption(m: SundialMoment, place: string, nextSunrise: number | null, time: (ms: number) => string): ReactNode {
  let extra = "";
  if (m.polar === "night") extra = ". The sun stays down all day today.";
  else if (m.polar === "day") extra = ". The sun stays up all day today.";
  else if (m.altitude <= 0) {
    if (m.sunrise !== null && m.time < m.sunrise) extra = `. The sun comes back at ${time(m.sunrise)}.`;
    else if (nextSunrise !== null) extra = `. The sun comes back tomorrow at ${time(nextSunrise)}.`;
    else if (m.sunset !== null) extra = `. The sun set at ${time(m.sunset)}.`;
  }
  return (
    <>
      <span className="anwyn-sundial-time">{m.formatted}</span> in {place}
      {extra}
    </>
  );
}

/** Real browsers expose animated lengths (cx.baseVal); jsdom doesn't, so attributes are the fallback. */
const animated = (v: unknown): v is SVGAnimatedLength => typeof v === "object" && v !== null && "baseVal" in v;

const stateOf = (altitude: number): string => (altitude > 0 ? "day" : altitude > -8 ? "twilight" : "night");

interface Engine {
  paint(): void;
}

/** The real sun's shadow for a place on Earth, right now. Move across it to scrub through the day. */
export function Sundial({
  latitude,
  longitude,
  timeZone,
  place,
  time,
  locale,
  hourCycle,
  caption = true,
  theme = "auto",
  label,
  className,
  style,
  ref,
  ...rest
}: SundialProps) {
  const uid = useDomId("anwyn-sundial");
  const still = useReducedMotion();
  const stillRef = useLatest(still);

  const lat = useMemo(() => {
    if (!Number.isFinite(latitude)) {
      warnOnce("sundial-coords", "Sundial: latitude and longitude must be finite numbers; using 0.");
      return 0;
    }
    return clamp(latitude, -90, 90);
  }, [latitude]);
  const lon = useMemo(() => {
    if (!Number.isFinite(longitude)) {
      warnOnce("sundial-coords", "Sundial: latitude and longitude must be finite numbers; using 0.");
      return 0;
    }
    return ((((longitude + 180) % 360) + 360) % 360) - 180;
  }, [longitude]);
  const zone = useMemo(() => {
    const z = makeZone(timeZone, lon);
    if (!z.valid) warnOnce("sundial-zone", `Sundial: unknown time zone "${timeZone}"; using mean solar time for the longitude.`);
    return z;
  }, [timeZone, lon]);
  const fmt = useMemo(() => makeFormats(locale, hourCycle), [locale, hourCycle]);
  const fixedMs = time === undefined ? NaN : +time;
  const fixed = Number.isFinite(fixedMs) ? fixedMs : null;

  const rootRef = useRef<HTMLElement | null>(null);
  const merged = useMergedRefs(ref, rootRef);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const shadowGroup = useRef<SVGGElement | null>(null);
  const shadowEl = useRef<SVGPathElement | null>(null);
  const pinHi = useRef<SVGCircleElement | null>(null);
  const veil = useRef<SVGCircleElement | null>(null);
  const gradient = useRef<SVGRadialGradientElement | null>(null);
  const blur = useRef<SVGFEGaussianBlurElement | null>(null);
  const engine = useRef<Engine | null>(null);

  const [dayState, setDayState] = useState<DayState | null>(null);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;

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

    engine.current = { paint };
    sunPosition(shown, lat, lon, pos);
    publishDay();
    paint();
    emit(0);
    settle = false;
    ready = true;
    arm();

    return () => {
      engine.current = null;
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
  }, [lat, lon, zone, fixed, fmt, stillRef]);

  // The shadow and hour marks exist only after the day is known; draw them once they are in the DOM.
  useEffect(() => {
    engine.current?.paint();
  }, [dayState]);

  const name = label ?? `Sundial for ${place}`;
  const moment = view?.moment ?? null;
  const timeFor = (ms: number): string => clock(fmt.time, zone, ms);

  let captionNode: ReactNode = null;
  if (caption) {
    if (!moment) {
      captionNode = (
        <>
          {place} <span className="anwyn-sundial-time">{NBSP}</span>
        </>
      );
    } else if (typeof caption === "function") captionNode = caption(moment);
    else captionNode = defaultCaption(moment, place, dayState?.nextSunrise ?? null, timeFor);
  }

  const days = dayState?.day ?? null;
  const dial: Record<string, string | number | undefined> = view
    ? {
        role: "slider",
        "aria-valuemin": 0,
        "aria-valuemax": 1439,
        "aria-valuenow": view.minutes,
        "aria-valuetext": valueText(view.moment, timeFor),
      }
    : { role: "img" };

  return (
    <figure
      {...rest}
      ref={merged}
      className={cx("anwyn-sundial", className)}
      style={style}
      data-anwyn-theme={theme}
      data-anwyn-state={moment ? stateOf(moment.altitude) : "pending"}
      data-anwyn-live={moment?.live ? "" : undefined}
    >
      <svg ref={svgRef} className="anwyn-sundial-dial" viewBox="-200 -200 400 400" aria-label={name} tabIndex={0} {...dial}>
        <defs>
          <radialGradient ref={gradient} id={`${uid}-face`} cx="0.5" cy="0.5" r="0.75">
            <stop offset="0" className="anwyn-sundial-stop-hi" />
            <stop offset="1" className="anwyn-sundial-stop-lo" />
          </radialGradient>
          <filter id={`${uid}-soft`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur ref={blur} stdDeviation="1.6" />
          </filter>
        </defs>
        <circle className="anwyn-sundial-rim" r="184" />
        <g className="anwyn-sundial-bezel">
          <circle r="184" />
          <circle r="176" />
          {SCALE_MARKS.map((m, i) => (
            <line key={i} x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} className={m.major ? "anwyn-sundial-mark-major" : undefined} />
          ))}
        </g>
        {SCALE_LABELS.map((l) => (
          <text key={l.text} className="anwyn-sundial-bearing" x={l.x} y={l.y} transform={`rotate(${String(l.rotate)} ${String(l.x)} ${String(l.y)})`}>
            {l.text}
          </text>
        ))}
        <circle className="anwyn-sundial-face" r="160" fill={`url(#${uid}-face)`} />
        <circle className="anwyn-sundial-ring" r="160" />
        <circle className="anwyn-sundial-ring anwyn-sundial-ring-dashed" r="132" />
        {CARDINALS.map((c) => (
          <text key={c.text} className={cx("anwyn-sundial-north", c.text !== "N" && "anwyn-sundial-cardinal")} x={c.x} y={c.y}>
            {c.text}
          </text>
        ))}
        {/* Engraved on the side the noon shadow never reaches: south of the pin up north, north of it down south. */}
        <text className="anwyn-sundial-inscription" y={lat < 0 ? -106 : 92}>
          {place.toUpperCase()}
        </text>
        <text className="anwyn-sundial-inscription anwyn-sundial-coords" y={lat < 0 ? -92 : 106}>
          {`${Math.abs(lat).toFixed(2)}° ${lat < 0 ? "S" : "N"} · ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? "W" : "E"}`}
        </text>
        {days ? (
          <>
            {days.curve ? <path className="anwyn-sundial-curve" d={days.curve} /> : null}
            <g className="anwyn-sundial-hours">
              {days.hours.map((h) => (
                <g key={h.hour} className={cx("anwyn-sundial-hour", h.major && "anwyn-sundial-hour-major")}>
                  <line x1={h.x1} y1={h.y1} x2={h.x2} y2={h.y2} />
                  <text x={h.lx} y={h.ly} className={h.major ? undefined : "anwyn-sundial-label-minor"}>
                    {h.label}
                  </text>
                </g>
              ))}
              {days.hours.map((h) => (h.dot ? <circle key={`d${h.hour}`} className="anwyn-sundial-dot" cx={h.dot.x} cy={h.dot.y} r="1.8" /> : null))}
            </g>
            <g ref={shadowGroup} className="anwyn-sundial-shadow" filter={`url(#${uid}-soft)`}>
              <path ref={shadowEl} />
            </g>
          </>
        ) : null}
        <circle className="anwyn-sundial-pin" r="4.6" />
        <circle ref={pinHi} className="anwyn-sundial-pin-hi" r="1.8" />
        <circle ref={veil} className="anwyn-sundial-veil" r="184" />
      </svg>
      {caption ? <figcaption className="anwyn-sundial-caption">{captionNode}</figcaption> : null}
    </figure>
  );
}
