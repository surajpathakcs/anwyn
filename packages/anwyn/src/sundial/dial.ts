import { sunDay, sunPosition, type SunDay, type SunPosition } from "./sun";
import type { Zone } from "./zone";

export const FACE = 160; // dial face radius
export const RIM = 184;
export const PIN = 49; // pin height in the same units: the shadow reaches the face edge at 17° altitude
export const REACH = 158; // longest drawn shadow / curve radius
export const TICK_IN = 138;
export const TICK_OUT = 154;
export const TICK_MAJOR_IN = 133; // hour ticks
export const LABEL_R = 118; // hour numbers

/** Shadow length on the dial for an altitude (radians > 0), capped at REACH. */
export const shadowLength = (alt: number): number => Math.min(REACH, PIN / Math.tan(alt));

const round2 = (v: number): number => Math.round(v * 100) / 100;

/**
 * The shadow as a path: a tapered strip from the pin (half-width 3) to a rounded tip (half-width 1.2).
 * Returns "" when the sun is down.
 */
export function shadowPath(alt: number, az: number): string {
  if (alt <= 0) return "";
  const len = shadowLength(alt);
  if (len < 1) return ""; // sun overhead: the shadow hides under the pin
  const dx = -Math.sin(az);
  const dy = Math.cos(az); // along the shadow
  const px = -dy;
  const py = dx; // across it
  const r = round2;
  const tx = dx * len;
  const ty = dy * len;
  return `M${r(px * 3)} ${r(py * 3)}L${r(tx + px * 1.2)} ${r(ty + py * 1.2)}A1.2 1.2 0 0 1 ${r(tx - px * 1.2)} ${r(ty - py * 1.2)}L${r(-px * 3)} ${r(-py * 3)}Z`;
}

export interface DialHour {
  hour: number;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  lx: number;
  ly: number;
  major: boolean;
  dot: { x: number; y: number } | null;
}

/** Everything drawn for one local day. */
export interface DialDay {
  start: number; // local midnight, UTC ms
  end: number; // next local midnight
  sun: SunDay;
  /** Pointer range for scrubbing: 45 minutes either side of daylight, or the whole day. */
  from: number;
  to: number;
  hours: DialHour[];
  /** The tip's path through the day, clipped to REACH; "" if the sun never rises. */
  curve: string;
}

/**
 * The UTC ms of each wall-clock hour 0..23 of the local day starting at `start`, or NaN for an hour
 * the clocks skip that day. A repeated hour (clocks going back) gives its first occurrence.
 */
export function wallHours(zone: Zone, start: number): number[] {
  const out: number[] = [];
  for (let h = 0; h < 24; h++) {
    const t = zone.at(start, h * 60);
    out.push(zone.minutes(t) === h * 60 ? t : NaN);
  }
  return out;
}

/** Everything drawn for the local day containing `ms`. `hourLabel` formats an hour mark's time. Pure: no DOM, no clock. */
export function dialDay(zone: Zone, ms: number, lat: number, lon: number, hourLabel: (ms: number) => string): DialDay {
  const start = zone.dayStart(ms);
  const end = zone.dayEnd(start);
  const sun = sunDay(start, end, lat, lon);
  const p: SunPosition = { altitude: 0, azimuth: 0 };

  const hours: DialHour[] = [];
  const times = wallHours(zone, start);
  for (let h = 0; h < 24; h++) {
    const t = times[h];
    if (Number.isNaN(t)) continue;
    sunPosition(t, lat, lon, p);
    if (p.altitude <= 0) continue;
    const major = h % 3 === 0;
    const b = p.azimuth + Math.PI;
    const ux = Math.sin(b);
    const uy = -Math.cos(b);
    const inner = major ? TICK_MAJOR_IN : TICK_IN;
    const len = PIN / Math.tan(p.altitude);
    hours.push({
      hour: h,
      label: hourLabel(t),
      x1: round2(ux * inner),
      y1: round2(uy * inner),
      x2: round2(ux * TICK_OUT),
      y2: round2(uy * TICK_OUT),
      lx: round2(ux * LABEL_R),
      ly: round2(uy * LABEL_R),
      major,
      dot: len <= REACH ? { x: round2(ux * len), y: round2(uy * len) } : null,
    });
  }

  let curve = "";
  const { sunrise, sunset } = sun;
  const whole = sun.polar === "day" || (sunrise !== null && sunset !== null && sunset < sunrise);
  const a = whole ? start : sunrise;
  const b = whole ? end : sunset;
  if (a !== null && b !== null) {
    let pen = false;
    for (let t = a; t <= b; t += 300000) {
      sunPosition(t, lat, lon, p);
      const len = p.altitude > 0 ? PIN / Math.tan(p.altitude) : Infinity;
      if (len <= REACH) {
        const x = round2(-Math.sin(p.azimuth) * len);
        const y = round2(Math.cos(p.azimuth) * len);
        curve += `${pen ? "L" : "M"}${x} ${y}`;
        pen = true;
      } else pen = false;
    }
  }

  let from = start;
  let to = end - 60000;
  if (sunrise !== null && sunset !== null && sunrise < sunset) {
    from = Math.max(start, sunrise - 45 * 60000);
    to = Math.min(end - 60000, sunset + 45 * 60000);
  }
  return { start, end, sun, from, to, hours, curve };
}

const POINTS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"] as const;
/** The compass word for a bearing in degrees clockwise from north. */
export const compass = (azDeg: number): string => POINTS[Math.round((((azDeg % 360) + 360) % 360) / 45) % 8];


/** One mark on the bezel's fixed degree scale (compass bearings, north up, clockwise). */
export interface ScaleMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
}

/** One bearing number on the bezel, set along the circle. */
export interface ScaleLabel {
  x: number;
  y: number;
  rotate: number;
  text: string;
}

export const BEZEL_IN = 176; // inner line of the bezel; the degree scale sits between it and RIM
export const SCALE_LABEL_R = 192; // bearing numbers, just outside the rim
export const POINT_R = 167; // N, E, S, W

const at = (deg: number, r: number): { x: number; y: number } => {
  const a = (deg * Math.PI) / 180;
  return { x: round2(Math.sin(a) * r), y: round2(-Math.cos(a) * r) };
};

/** The bezel's degree scale: a mark every 5°, a long one every 30°. Fixed geometry, the same on server and client. */
export const SCALE_MARKS: readonly ScaleMark[] = Array.from({ length: 72 }, (_, i) => {
  const deg = i * 5;
  const major = deg % 30 === 0;
  const a = at(deg, BEZEL_IN);
  const b = at(deg, major ? RIM : BEZEL_IN + 3.5);
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, major };
});

/** Bearing numbers every 30°, upright along the circle (north is lettered instead). */
export const SCALE_LABELS: readonly ScaleLabel[] = Array.from({ length: 11 }, (_, i) => {
  const deg = (i + 1) * 30;
  const p = at(deg, SCALE_LABEL_R);
  return { x: p.x, y: p.y, rotate: deg > 90 && deg < 270 ? deg - 180 : deg, text: String(deg).padStart(3, "0") };
});

/** The four cardinal letters, inside the bezel. */
export const CARDINALS: readonly ScaleLabel[] = (["N", "E", "S", "W"] as const).map((text, i) => {
  const p = at(i * 90, POINT_R);
  return { x: p.x, y: p.y, rotate: 0, text };
});
