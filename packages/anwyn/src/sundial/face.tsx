import type { Ref } from "react";
import { cx } from "../internal/cx";
import { CARDINALS, SCALE_LABELS, SCALE_MARKS, type DialDay } from "./dial";

interface DialFaceProps {
  /** Prefix for the gradient and filter ids. */
  uid: string;
  lat: number;
  lon: number;
  place: string;
  /** Null until the day is known (on the server, and before the effect runs). */
  days: DialDay | null;
  gradientRef: Ref<SVGRadialGradientElement>;
  blurRef: Ref<SVGFEGaussianBlurElement>;
  shadowGroupRef: Ref<SVGGElement>;
  shadowRef: Ref<SVGPathElement>;
  pinHiRef: Ref<SVGCircleElement>;
  veilRef: Ref<SVGCircleElement>;
}

/** Everything inside the dial's SVG. The engine moves the shadow and the light through the refs. */
export function DialFace({
  uid,
  lat,
  lon,
  place,
  days,
  gradientRef,
  blurRef,
  shadowGroupRef,
  shadowRef,
  pinHiRef,
  veilRef,
}: DialFaceProps) {
  return (
    <>
      <defs>
        <radialGradient ref={gradientRef} id={`${uid}-face`} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0" className="anwyn-sundial-stop-hi" />
          <stop offset="1" className="anwyn-sundial-stop-lo" />
        </radialGradient>
        <filter id={`${uid}-soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur ref={blurRef} stdDeviation="1.6" />
        </filter>
      </defs>
      <circle className="anwyn-sundial-rim" r="184" />
      <g className="anwyn-sundial-bezel">
        <circle r="184" />
        <circle r="176" />
        {SCALE_MARKS.map((m, i) => (
          <line
            key={i}
            x1={m.x1}
            y1={m.y1}
            x2={m.x2}
            y2={m.y2}
            className={m.major ? "anwyn-sundial-mark-major" : undefined}
          />
        ))}
      </g>
      {SCALE_LABELS.map((l) => (
        <text
          key={l.text}
          className="anwyn-sundial-bearing"
          x={l.x}
          y={l.y}
          transform={`rotate(${String(l.rotate)} ${String(l.x)} ${String(l.y)})`}
        >
          {l.text}
        </text>
      ))}
      <circle className="anwyn-sundial-face" r="160" fill={`url(#${uid}-face)`} />
      <circle className="anwyn-sundial-ring" r="160" />
      <circle className="anwyn-sundial-ring anwyn-sundial-ring-dashed" r="132" />
      {CARDINALS.map((c) => (
        <text
          key={c.text}
          className={cx("anwyn-sundial-north", c.text !== "N" && "anwyn-sundial-cardinal")}
          x={c.x}
          y={c.y}
        >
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
            {days.hours.map((h) =>
              h.dot ? (
                <circle key={`d${h.hour}`} className="anwyn-sundial-dot" cx={h.dot.x} cy={h.dot.y} r="1.8" />
              ) : null,
            )}
          </g>
          <g ref={shadowGroupRef} className="anwyn-sundial-shadow" filter={`url(#${uid}-soft)`}>
            <path ref={shadowRef} />
          </g>
        </>
      ) : null}
      <circle className="anwyn-sundial-pin" r="4.6" />
      <circle ref={pinHiRef} className="anwyn-sundial-pin-hi" r="1.8" />
      <circle ref={veilRef} className="anwyn-sundial-veil" r="184" />
    </>
  );
}
