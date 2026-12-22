import { DEG } from "../internal/math";

/** Where the sun is, seen from a place: altitude above the horizon and azimuth clockwise from north, radians. */
export interface SunPosition {
  altitude: number;
  azimuth: number;
}

/** Days since 2000-01-01 12:00 UTC. */
const days = (ms: number): number => ms / 86400000 - 10957.5;

/** Writes the sun's position at `ms` for (lat, lon) in degrees into `out`. */
export function sunPosition(ms: number, lat: number, lon: number, out: SunPosition): SunPosition {
  const d = days(ms);
  const g = (357.529 + 0.98560028 * d) * DEG;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const e = (23.439 - 0.00000036 * d) * DEG;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (((18.697374558 + 24.06570982441908 * d) % 24) + 24) % 24;
  const H = (gmst * 15 + lon) * DEG - ra;
  const f = lat * DEG;
  out.altitude = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
  out.azimuth = az < 0 ? az + 2 * Math.PI : az;
  return out;
}

/** The sun's declination at `ms`, degrees. */
export function declination(ms: number): number {
  const d = days(ms);
  const g = (357.529 + 0.98560028 * d) * DEG;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const e = (23.439 - 0.00000036 * d) * DEG;
  return Math.asin(Math.sin(e) * Math.sin(L)) / DEG;
}

const HORIZON = -0.833 * DEG;

// `p` is a reusable position object owned by the caller (one per sunDay/transit call; no module-level state).
const above = (ms: number, lat: number, lon: number, p: SunPosition): number =>
  sunPosition(ms, lat, lon, p).altitude - HORIZON;

function bisect(a: number, b: number, lat: number, lon: number, p: SunPosition): number {
  let fa = above(a, lat, lon, p);
  for (let i = 0; i < 20 && b - a > 1000; i++) {
    const m = (a + b) / 2;
    const fm = above(m, lat, lon, p);
    if (fa <= 0 === fm <= 0) {
      a = m;
      fa = fm;
    } else b = m;
  }
  return Math.round((a + b) / 2);
}

export interface SunDay {
  sunrise: number | null;
  sunset: number | null;
  polar: "day" | "night" | null;
}

/** Sunrise and sunset within [start, end) (one local day), or the polar case. */
export function sunDay(start: number, end: number, lat: number, lon: number): SunDay {
  const STEP = 600000;
  const p: SunPosition = { altitude: 0, azimuth: 0 };
  let sunrise: number | null = null;
  let sunset: number | null = null;
  let up = false;
  let down = false;
  let t0 = start;
  let a0 = above(start, lat, lon, p);
  if (a0 > 0) up = true;
  else down = true;
  for (let t = start + STEP; t0 < end; t += STEP) {
    const t1 = Math.min(t, end);
    const a1 = above(t1, lat, lon, p);
    if (a1 > 0) up = true;
    else down = true;
    if (a0 <= 0 && a1 > 0 && sunrise === null) sunrise = bisect(t0, t1, lat, lon, p);
    if (a0 > 0 && a1 <= 0 && sunset === null) sunset = bisect(t0, t1, lat, lon, p);
    t0 = t1;
    a0 = a1;
  }
  return { sunrise, sunset, polar: !down ? "day" : !up ? "night" : null };
}

/** The moment the sun crosses the meridian (solar noon) within [start, end), by ternary search on altitude around the sampled maximum. */
export function transit(start: number, end: number, lat: number, lon: number): number {
  const p: SunPosition = { altitude: 0, azimuth: 0 };
  let best = start;
  let bestAlt = -Infinity;
  for (let t = start; t < end; t += 600000) {
    const a = sunPosition(t, lat, lon, p).altitude;
    if (a > bestAlt) {
      bestAlt = a;
      best = t;
    }
  }
  let lo = best - 600000;
  let hi = best + 600000;
  for (let i = 0; i < 40; i++) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    if (sunPosition(m1, lat, lon, p).altitude < sunPosition(m2, lat, lon, p).altitude) lo = m1;
    else hi = m2;
  }
  return Math.round((lo + hi) / 2);
}
