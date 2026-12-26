"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useDomId } from "../internal/dom-id";
import { clamp } from "../internal/math";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { createDial, type Dial } from "./engine";
import { DialFace } from "./face";
import { captionExtra, clock, makeFormats, valueText } from "./format";
import type { DayState, SundialMoment, SundialProps, View } from "./types";
import { makeZone } from "./zone";

const NBSP = "\u00a0";

function defaultCaption(
  m: SundialMoment,
  place: string,
  nextSunrise: number | null,
  time: (ms: number) => string,
): ReactNode {
  const extra = captionExtra(m, nextSunrise, time);
  return (
    <>
      <span className="anwyn-sundial-time">{m.formatted}</span> in {place}
      {extra}
    </>
  );
}

const stateOf = (altitude: number): string => (altitude > 0 ? "day" : altitude > -8 ? "twilight" : "night");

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
    if (!z.valid)
      warnOnce("sundial-zone", `Sundial: unknown time zone "${timeZone}"; using mean solar time for the longitude.`);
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
  const engine = useRef<Dial | null>(null);

  const [dayState, setDayState] = useState<DayState | null>(null);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;

    const dial = createDial({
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
    });
    engine.current = dial;

    return () => {
      engine.current = null;
      dial.dispose();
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
      <div className="anwyn-sundial-in">
        <svg
          ref={svgRef}
          className="anwyn-sundial-dial"
          viewBox="-200 -200 400 400"
          aria-label={name}
          tabIndex={0}
          {...dial}
        >
          <DialFace
            uid={uid}
            lat={lat}
            lon={lon}
            place={place}
            days={days}
            gradientRef={gradient}
            blurRef={blur}
            shadowGroupRef={shadowGroup}
            shadowRef={shadowEl}
            pinHiRef={pinHi}
            veilRef={veil}
          />
        </svg>
      </div>
      {caption ? <figcaption className="anwyn-sundial-caption">{captionNode}</figcaption> : null}
    </figure>
  );
}
