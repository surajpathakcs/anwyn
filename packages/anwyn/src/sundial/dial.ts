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

