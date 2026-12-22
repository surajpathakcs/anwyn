# Sundial

Entry `anwyn/sundial` · component `Sundial` · stylesheet `anwyn/sundial.css` · class prefix `anwyn-sundial` · variables `--anwyn-sundial-*`.
Read `CONVENTIONS.md` and `FOUNDATION.md` §1 first. You own `packages/anwyn/src/sundial/**`, `packages/anwyn/test/browser/sundial.browser.test.ts` and `apps/docs/app/sundial/**`. Touch nothing else.

## 1. Feel

A small stone garden sundial seen from above, with a brass pin in the middle. Its shadow falls exactly where the real sun would cast it in the place you name, right now, and creeps as the day goes. Around the rim, today's hours are marked where the shadow will actually fall at each hour, so the marks themselves change with the seasons and the place, and a faint curve shows the path the shadow's tip takes today. Move across the dial and you move through the day: the shadow swings, lengthens toward evening and fades at sunset; let go and it eases back to now. At night the dial lies in a soft cool dusk with no shadow, and the caption tells you when the sun comes back. No moon, no stars, no lamp: just the stone without its sun.

## 2. Public API

```ts
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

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

/** The real sun's shadow for a place on Earth, right now. Move across it to scrub through the day. */
export function Sundial(props: SundialProps): React.ReactElement;
```

Validation: `latitude` clamped to [−90, 90]; `longitude` wrapped into [−180, 180) (`((lon + 180) % 360 + 360) % 360 − 180`); non-finite values → 0 with `warnOnce("sundial-coords", …)`. Invalid `timeZone` (constructor throws `RangeError`) → mean solar time for the longitude (`offset = round(longitude × 4)` minutes) and `warnOnce("sundial-zone", "Sundial: unknown time zone \"…\"; using mean solar time for the longitude.")`. Invalid `locale` → the default locale, `warnOnce("sundial-locale", …)`. Invalid `time` (NaN) → live.

## 3. DOM

```html
<figure class="anwyn-sundial {className}" data-anwyn-theme="auto" data-anwyn-state="pending" style="{style}" {...rest} ref>
  <svg class="anwyn-sundial-dial" viewBox="-200 -200 400 400" role="img" aria-label="Sundial for Kathmandu" tabindex="0">
    <defs>
      <radialGradient id="{uid}-face" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0" class="anwyn-sundial-stop-hi" /><stop offset="1" class="anwyn-sundial-stop-lo" />
      </radialGradient>
      <filter id="{uid}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" /></filter>
    </defs>
    <circle class="anwyn-sundial-rim" r="184" />
    <circle class="anwyn-sundial-face" r="160" fill="url(#{uid}-face)" />
    <circle class="anwyn-sundial-ring" r="156" /><circle class="anwyn-sundial-ring" r="132" />
    <text class="anwyn-sundial-north" y="-172">N</text>
    <!-- after mount, from today's data: -->
    <path class="anwyn-sundial-curve" d="..." />
    <g class="anwyn-sundial-hours">
      <g class="anwyn-sundial-hour anwyn-sundial-hour-major"><line .../><text ...>12</text></g>
      <g class="anwyn-sundial-hour"><line .../><text class="anwyn-sundial-label-minor">1</text></g>
      <circle class="anwyn-sundial-dot" .../>  (one per hour where the tip lands on the dial)
    </g>
    <g class="anwyn-sundial-shadow" filter="url(#{uid}-soft)"><path d="..." /></g>
    <circle class="anwyn-sundial-pin" r="4.6" /><circle class="anwyn-sundial-pin-hi" r="1.8" />
    <circle class="anwyn-sundial-veil" r="184" />
  </svg>
  <figcaption class="anwyn-sundial-caption">3:42 PM in Kathmandu</figcaption>
</figure>
```

- `uid` from `useDomId("anwyn-sundial")`.
- Before mount (server and first client render): `role="img"` with the `aria-label`, no curve, no hours, no shadow; pin and veil present (veil opacity 0); caption `{place}` followed by a non-breaking space placeholder for the time (`<span class="anwyn-sundial-time"> </span>` with `min-width: 6ch` so it doesn't jump). `tabindex="0"` is rendered from the start.
- After mount: `role="slider"` with `aria-label`, `aria-valuemin="0"`, `aria-valuemax="1439"`, `aria-valuenow` = minutes after local midnight of the shown time, `aria-valuetext` (§9).
- `data-anwyn-state`: `pending`, `day` (sun above 0°), `twilight` (−8° to 0°), `night` (below −8°). `data-anwyn-live` present while showing the live (or `time`) moment.

## 4. Stylesheet (`sundial.css`, complete)

```css
/*
 * Anwyn · Sundial. The real sun's shadow on a small stone dial.
 * Static parts are drawn by React from today's data; the shadow, pin light, face light and veil are
 * updated by JS while the shown time moves.
 */
@import "../internal/theme.css";

:where(.anwyn-sundial) {
  --anwyn-sundial-size: 22rem;
  --anwyn-sundial-rim: #d9d3c6;
  --anwyn-sundial-face-hi: #f3efe7;
  --anwyn-sundial-face-lo: #ddd6c8;
  --anwyn-sundial-line: #b9b09f;
  --anwyn-sundial-ink: #5f5748;
  --anwyn-sundial-shadow: rgb(40 34 26 / 0.42);
  --anwyn-sundial-pin: #8a6a3c;
  --anwyn-sundial-pin-hi: #e0c38f;
  --anwyn-sundial-night: rgb(20 24 40 / 0.35);
  --anwyn-sundial-caption: currentColor;
  --anwyn-sundial-ring-focus: currentColor;
  @variant anwyn-dark {
    --anwyn-sundial-rim: #2a2925;
    --anwyn-sundial-face-hi: #45423b;
    --anwyn-sundial-face-lo: #312f2a;
    --anwyn-sundial-line: #5a554b;
    --anwyn-sundial-ink: #b8af9d;
    --anwyn-sundial-shadow: rgb(0 0 0 / 0.55);
    --anwyn-sundial-pin: #9a7a48;
    --anwyn-sundial-pin-hi: #d8bd8c;
    --anwyn-sundial-night: rgb(5 8 20 / 0.45);
  }
}

.anwyn-sundial {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: var(--anwyn-sundial-size); /* this and margin sit in @layer base, so a className wins */
  margin: 0;
  container-type: inline-size;
}

.anwyn-sundial-dial {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  border-radius: 50%;
  touch-action: pan-y;
  cursor: ew-resize;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
}
.anwyn-sundial-dial:focus-visible {
  outline: 2px solid var(--anwyn-sundial-ring-focus);
  outline-offset: 4px;
}
.anwyn-sundial-dial:focus:not(:focus-visible) {
  outline: none;
}

.anwyn-sundial-rim { fill: var(--anwyn-sundial-rim); }
.anwyn-sundial-stop-hi { stop-color: var(--anwyn-sundial-face-hi); }
.anwyn-sundial-stop-lo { stop-color: var(--anwyn-sundial-face-lo); }
.anwyn-sundial-ring { fill: none; stroke: var(--anwyn-sundial-line); stroke-width: 0.6; }
.anwyn-sundial-north {
  fill: var(--anwyn-sundial-ink);
  font-size: 9px;
  letter-spacing: 2px;
  text-anchor: middle;
  dominant-baseline: central;
  opacity: 0.7;
}
.anwyn-sundial-curve {
  fill: none;
  stroke: var(--anwyn-sundial-line);
  stroke-width: 0.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.anwyn-sundial-hour line { stroke: var(--anwyn-sundial-ink); stroke-width: 0.8; stroke-linecap: round; }
.anwyn-sundial-hour-major line { stroke-width: 1.6; }
.anwyn-sundial-hour text {
  fill: var(--anwyn-sundial-ink);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-anchor: middle;
  dominant-baseline: central;
}
.anwyn-sundial-dot { fill: var(--anwyn-sundial-ink); }
.anwyn-sundial-shadow { fill: var(--anwyn-sundial-shadow); }
.anwyn-sundial-pin { fill: var(--anwyn-sundial-pin); }
.anwyn-sundial-pin-hi { fill: var(--anwyn-sundial-pin-hi); }
.anwyn-sundial-veil { fill: var(--anwyn-sundial-night); opacity: 0; pointer-events: none; }

.anwyn-sundial-caption {
  margin-top: 1rem;
  color: var(--anwyn-sundial-caption);
  font-size: 0.875rem;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  text-align: center;
  opacity: 0.75;
}
.anwyn-sundial-time {
  display: inline-block;
  min-width: 6ch;
}

/* Small dials keep only every third hour's number. */
@container (max-width: 280px) {
  .anwyn-sundial-label-minor { display: none; }
}
```

Variables (docs table): size `22rem`; rim, face-hi, face-lo, line, ink, shadow, pin, pin-hi, night, caption, ring-focus with the values above.

Contrast: hour numbers (`ink`) against the face: light #5f5748 on #ddd6c8 ≈ 4.9:1 and on #f3efe7 ≈ 6.1:1; dark #b8af9d on #45423b ≈ 4.6:1 and on #312f2a ≈ 6.2:1.

## 5. Files

```
src/sundial/index.tsx        component, lifecycle, events
src/sundial/sun.ts           sun position, declination, rise/set, transit (pure)
src/sundial/zone.ts          time-zone offsets and local days through Intl (pure, no DOM)
src/sundial/dial.ts          dial geometry: shadow, hour marks, the day curve, words (pure)
src/sundial/sundial.css
src/sundial/sun.node.test.ts
src/sundial/zone.node.test.ts
src/sundial/dial.node.test.ts
src/sundial/sundial.ssr.test.tsx
src/sundial/sundial.dom.test.tsx
```

## 6. Astronomy (`sun.ts`)

The lab formula (a standard low-precision solar position, good to about 0.01° in this century), kept and made allocation-free:

```ts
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
```

Rise, set and the polar cases: the sun's centre at −0.833° (refraction plus the sun's radius) is sunrise/sunset. Scan the local day in 10-minute steps and bisect each crossing to the second.

```ts
const HORIZON = -0.833 * DEG;

// `p` is a reusable position object owned by the caller (one per sunDay/transit call; no module-level state).
const above = (ms: number, lat: number, lon: number, p: SunPosition): number => sunPosition(ms, lat, lon, p).altitude - HORIZON;

function bisect(a: number, b: number, lat: number, lon: number, p: SunPosition): number {
  let fa = above(a, lat, lon, p);
  for (let i = 0; i < 20 && b - a > 1000; i++) {
    const m = (a + b) / 2;
    const fm = above(m, lat, lon, p);
    if (fa <= 0 === fm <= 0) { a = m; fa = fm; } else b = m;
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
  if (a0 > 0) up = true; else down = true;
  for (let t = start + STEP; t0 < end; t += STEP) {
    const t1 = Math.min(t, end);
    const a1 = above(t1, lat, lon, p);
    if (a1 > 0) up = true; else down = true;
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
    if (a > bestAlt) { bestAlt = a; best = t; }
  }
  let lo = best - 600000, hi = best + 600000;
  for (let i = 0; i < 40; i++) {
    const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
    if (sunPosition(m1, lat, lon, p).altitude < sunPosition(m2, lat, lon, p).altitude) lo = m1; else hi = m2;
  }
  return Math.round((lo + hi) / 2);
}
```

`transit` is used only by tests and the docs ("solar noon"); it is exported for them. (At the poles altitude barely changes over a day; transit is still defined by the maximum, which is fine for tests at ordinary latitudes.)

Reference values. Each was computed with exactly this formula (rise and set at the −0.833° horizon, local days from the place's time zone) and checked against a second, independent implementation of the same formula (a scan-and-bisect solver with its own time-zone helper); the two agree to the second. Use them in tests with the tolerances given. Times are local wall-clock times in the place's zone, to the second; `sunDay` finds crossings to about a second, so ± 60 s is a comfortable tolerance that still catches a wrong zone or a wrong day (those are off by many minutes).

| Case | Expected | Tolerance |
|---|---|---|
| Declination 2026-03-20 14:46 UTC (equinox) | 0.00° | ± 0.05° |
| Declination 2026-06-21 08:24 UTC (solstice) | 23.44° | ± 0.02° |
| Solar noon (`transit`) 2026-11-03, lat 51.5, lon 0 | 11:43:15 UTC | ± 60 s |
| Kathmandu (27.7172, 85.324, "Asia/Kathmandu", UTC+5:45) 2026-12-21 | sunrise 06:49:58, sunset 17:13:17 | ± 60 s |
| Kathmandu 2026-12-21, solar noon (`transit`) | 12:01:38; altitude 38.85°, azimuth 180.0° at that moment | ± 60 s; ± 0.05°; ± 0.1° |
| Kathmandu 2026-12-21 12:00 | altitude 38.85°, azimuth 179.52° | ± 0.1° |
| Kathmandu 2026-12-21 15:00 | altitude 23.18°, azimuth 224.47° | ± 0.1° |
| Kathmandu 2026-12-21 06:00 / 07:00 / 17:00 | altitude −10.97° / +1.15° / +1.79° | ± 0.1° |
| Kathmandu 2026-06-21 | sunrise 05:08:31, sunset 19:02:24 | ± 60 s |
| Greenwich (51.4779, −0.0015, "Europe/London") 2026-06-21, BST | sunrise 04:42:45, sunset 21:20:53 | ± 60 s |
| Greenwich 2026-06-21, solar noon (`transit`) | 13:01:50 BST; altitude 61.96° | ± 60 s; ± 0.05° |
| London (51.5074, −0.1278, "Europe/London") 2026-06-21, BST | sunrise 04:43:06, sunset 21:21:33 | ± 60 s |
| London 2026-03-29 (clocks go forward at 01:00 GMT) | the local day is 23 hours long; sunrise 06:42:52 BST, sunset 19:28:42 BST | exact; ± 60 s |
| London 2026-10-25 (clocks go back at 02:00 BST) | the local day is 25 hours long | exact |
| Sydney (−33.8688, 151.2093, "Australia/Sydney", AEDT UTC+11) 2026-12-21 | sunrise 05:40:38, sunset 20:05:23; solar noon 12:53:01 with the sun due north (azimuth 0°/360°) at altitude 79.56° | ± 60 s; ± 0.1°; ± 0.05° |
| Tromsø (69.6492, 18.9553, "Europe/Oslo") 2026-12-21 | polar "night": sunrise and sunset null; highest altitude −3.08° | ± 0.05° |
| Tromsø 2026-06-21 | polar "day": sunrise and sunset null; lowest altitude +3.08° | ± 0.05° |
| Longyearbyen (78.2232, 15.6267, "Arctic/Longyearbyen") 2026-12-21 | polar "night"; highest altitude −11.66° | ± 0.05° |
| Longyearbyen 2026-06-21 | polar "day"; lowest altitude +11.66° | ± 0.05° |

Notes on the cases: Tromsø's polar night never gets darker than −3.08° at noon, so its noon state is `twilight` (−8° to 0°), not `night`; Longyearbyen's is `night`. Azimuth near due north wraps between 359.99° and 0°: compare it as an angle (`min(|a − b|, 360 − |a − b|)`). The highest and lowest altitudes are the extremes of one-minute samples over the local day.

## 7. Time zones (`zone.ts`)

All wall-clock work goes through one per-instance object, created with `useMemo` on `[timeZone, longitude]`. No module-level caches.

```ts
export interface Zone {
  /** False when the time zone was unknown and mean solar time is used. */
  readonly valid: boolean;
  /** Minutes the place's clocks are ahead of UTC at `ms`. */
  offset(ms: number): number;
  /** The UTC ms of the local midnight that starts the local day containing `ms`. */
  dayStart(ms: number): number;
  /** The UTC ms of the next local midnight after `dayStartMs`. */
  dayEnd(dayStartMs: number): number;
  /** The UTC ms when the wall clock reads `minutes` after midnight on the day starting at `dayStartMs`. */
  at(dayStartMs: number, minutes: number): number;
  /** Minutes after local midnight shown by the wall clock at `ms` (0..1439). */
  minutes(ms: number): number;
}

export function makeZone(timeZone: string, longitude: number): Zone {
  let parts: Intl.DateTimeFormat | null = null;
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    });
  } catch {
    parts = null;
  }
  const solar = Math.round(longitude * 4);
  const offset = (ms: number): number => {
    if (!parts) return solar;
    let y = 0, mo = 0, d = 0, h = 0, mi = 0, s = 0;
    for (const p of parts.formatToParts(ms)) {
      const v = Number(p.value);
      if (p.type === "year") y = v; else if (p.type === "month") mo = v; else if (p.type === "day") d = v;
      else if (p.type === "hour") h = v === 24 ? 0 : v; else if (p.type === "minute") mi = v; else if (p.type === "second") s = v;
    }
    const wall = Date.UTC(y, mo - 1, d, h, mi, s);
    return Math.round((wall - (ms - (((ms % 1000) + 1000) % 1000))) / 60000);
  };
  const dayStart = (ms: number): number => {
    const off = offset(ms);
    const local = ms + off * 60000;
    const midnight = local - (((local % 86400000) + 86400000) % 86400000);
    let guess = midnight - off * 60000;
    const off2 = offset(guess);
    if (off2 !== off) guess = midnight - off2 * 60000;
    return guess;
  };
  const at = (start: number, minutes: number): number => {
    const guess = start + minutes * 60000;
    return guess + (offset(start) - offset(guess)) * 60000;
  };
  return {
    valid: parts !== null,
    offset,
    dayStart,
    dayEnd: (start) => dayStart(start + 26 * 3600000),
    at,
    minutes: (ms) => {
      const local = ms + offset(ms) * 60000;
      return Math.floor((((local % 86400000) + 86400000) % 86400000) / 60000);
    },
  };
}
```

`offset` allocates (formatToParts); it is called only when the day is computed and when the shown minute changes, never per frame.

Formatting: two formatters per instance (`useMemo` on `[locale, hourCycle]`), both with `timeZone: "UTC"`, applied to `ms + offset(ms) × 60000`. This one trick serves valid zones and the mean-solar fallback alike:
- time: `{ hour: "numeric", minute: "2-digit", hourCycle, timeZone: "UTC" }` → "3:42 PM" / "15:42".
- hour label: `{ hour: "numeric", hourCycle, timeZone: "UTC" }`, take only the `hour` part from `formatToParts` → "3" / "15".
(`hourCycle` undefined → the locale's default.)

## 8. The dial (`dial.ts`)

viewBox −200..200, north up, y down. Constants:

```ts
export const FACE = 160; // dial face radius
export const RIM = 184;
export const PIN = 49; // pin height in the same units: the shadow reaches the face edge at 17° altitude
export const REACH = 158; // longest drawn shadow / curve radius
export const TICK_IN = 138, TICK_OUT = 154, TICK_MAJOR_IN = 133; // hour ticks
export const LABEL_R = 118; // hour numbers
```

Shadow: points away from the sun. With azimuth A (clockwise from north) the shadow points to compass A + 180°; in SVG coordinates a compass bearing B is the unit vector (sin B, −cos B), so the shadow direction is (−sin A, cos A).

```ts
/** Shadow length on the dial for an altitude (radians > 0), capped at REACH. */
export const shadowLength = (alt: number): number => Math.min(REACH, PIN / Math.tan(alt));

/**
 * The shadow as a path: a tapered strip from the pin (half-width 3) to a rounded tip (half-width 1.2).
 * Returns "" when the sun is down. One string per call (allowed: called only while the shown time moves).
 */
export function shadowPath(alt: number, az: number): string {
  if (alt <= 0) return "";
  const len = shadowLength(alt);
  if (len < 1) return ""; // sun overhead: the shadow hides under the pin
  const dx = -Math.sin(az), dy = Math.cos(az); // along the shadow
  const px = -dy, py = dx; // across it
  const r = (v: number): number => Math.round(v * 100) / 100;
  const tx = dx * len, ty = dy * len;
  return `M${r(px * 3)} ${r(py * 3)}L${r(tx + px * 1.2)} ${r(ty + py * 1.2)}A1.2 1.2 0 0 1 ${r(tx - px * 1.2)} ${r(ty - py * 1.2)}L${r(-px * 3)} ${r(-py * 3)}Z`;
}
```

Visual parameters per shown moment (alt, az in radians; `deg = alt / DEG`):

| Thing | Value |
|---|---|
| Shadow opacity | `smoothstep(0, 4, deg) × (1 − 0.35 × smoothstep(100, REACH, len))` (fades into sunset; long shadows are softer) |
| Shadow blur | `feGaussianBlur.setStdDeviation(s, s)` with `s = 0.8 + 0.01 × len` |
| Pin highlight | centre at `(sin az, −cos az) × 1.4 × cos(alt)` (toward the sun); opacity `smoothstep(−4, 4, deg)` |
| Face light | gradient `cx = 0.5 + 0.1 × sin az × k`, `cy = 0.5 − 0.1 × cos az × k`, `k = smoothstep(−4, 4, deg) × cos(alt)` (set `cx.baseVal.value`, `cy.baseVal.value`) |
| Night veil opacity | `1 − smoothstep(−8, 0, deg)` |

Today's data (computed when the local day changes, in an effect, into React state):

```ts
export interface DialDay {
  start: number; // local midnight, UTC ms
  end: number; // next local midnight
  sun: SunDay;
  /** Pointer range for scrubbing: 45 minutes either side of daylight, or the whole day. */
  from: number;
  to: number;
  hours: { hour: number; label: string; x1: number; y1: number; x2: number; y2: number; lx: number; ly: number; major: boolean; dot: { x: number; y: number } | null }[];
  /** The tip's path through the day, clipped to REACH; "" if the sun never rises. */
  curve: string;
}

/**
 * The UTC ms of each wall-clock hour 0..23 of the local day starting at `start`, or NaN for an hour
 * the clocks skip that day. A repeated hour (clocks going back) gives its first occurrence.
 */
export function wallHours(zone: Zone, start: number): number[];

/**
 * Everything drawn for the local day containing `ms`. `hourLabel` formats an hour mark's time
 * (the component passes its hour formatter). Pure: no DOM, no clock.
 */
export function dialDay(zone: Zone, ms: number, lat: number, lon: number, hourLabel: (ms: number) => string): DialDay;
```

- Hours: for each wall-clock hour h = 0..23, `t = zone.at(start, h × 60)`. If `zone.minutes(t) !== h × 60`, that hour doesn't exist today (the clocks skipped it: in London on 2026-03-29, `at(start, 60)` lands on 00:00 GMT): skip it. Otherwise, if the sun's altitude at t is > 0: bearing `B = az + 180°`; unit `u = (sin B, −cos B)`; tick from `u × (major ? TICK_MAJOR_IN : TICK_IN)` to `u × TICK_OUT`; label at `u × LABEL_R`; `major = h % 3 === 0`; `dot = u × len` if `PIN / tan(alt) ≤ REACH`, else null. Labels from the hour formatter. Coordinates rounded to 2 decimals.
- Curve: sample from `sunrise` to `sunset` every 5 minutes (polar day: the whole day; when sunset < sunrise, i.e. the sun is up across midnight: the whole day), keeping only samples with altitude > 0 and `PIN / tan(alt) ≤ REACH`; consecutive kept samples are joined with `L`, a gap starts a new `M`. Rounded to 2 decimals.
- `from`/`to`: if both sunrise and sunset exist and sunrise < sunset: `[max(start, sunrise − 45 min), min(end − 60000, sunset + 45 min)]`; otherwise `[start, end − 60000]`.

Words for screen readers (`dial.ts`):

```ts
const POINTS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"] as const;
export const compass = (azDeg: number): string => POINTS[Math.round((((azDeg % 360) + 360) % 360) / 45) % 8];
```

## 9. Screen readers

- After mount the svg is `role="slider"`, named by `label` (default "Sundial for Kathmandu"), `aria-valuenow` = minutes after local midnight, `aria-valuetext`:
  - Sun up: "3:42 PM. The sun is 23° up, in the south-west." (altitude rounded to whole degrees, `compass(azimuth)`).
  - Sun down, before sunrise: "5:10 AM. The sun is down; it rises at 6:49 AM."
  - Sun down, after sunset: "9:10 PM. The sun is down; it set at 5:13 PM."
  - Polar night: "12:00 PM. The sun stays down all day today."
  - Polar day: "12:00 AM. The sun stays up all day today; it's 12° up, in the north."
- Before mount: `role="img"` with the same name.
- The caption is ordinary text and is read in order.
- The value text updates at most once per shown minute.

## 10. Lifecycle (`index.tsx`)

- `still = useReducedMotion()`. Zone and formatters memoised. `fixed` = the `time` prop as ms (or null).
- **Mount effect** `[latitude, longitude, zone, fixed]`: `now = fixed ?? Date.now()`; compute `day` for `zone.dayStart(now)` and set React state `day`; set `shown = target = now`; draw; state word from altitude; `mounted = true` (role becomes slider).
- **Clock** (only when `fixed` is null): a `setTimeout` to the next whole 30 seconds of wall time (`30000 − (Date.now() % 30000)`); on fire, if not scrubbing, `target = Date.now()` and wake; re-arm. Paused while the tab is hidden (visibilitychange: clear; on show: fire immediately and re-arm) and while the root is out of view (`observeInView`, rootMargin "100px": clear; back in view: fire and re-arm). Allowed under reduced motion (it carries information).
- **Day change**: whenever `target` falls outside `[day.start, day.end)` and we're live, recompute `day`.
- **Loop**: `createLoop({ target: root, step })`. `step(dt)`: `shown = still ? target : damp(shown, target, 10, dt)`; snap when `|target − shown| < 500`; `sunPosition(shown, …, pos)` into a reused object; write shadow `d` (only when the path string differs from the last one written: compare strings), shadow opacity, blur, pin highlight `cx/cy` (`.baseVal.value`), face gradient, veil opacity; if the shown minute changed: update the slider's `aria-valuenow`/`aria-valuetext` and the React `moment` state (throttled: at most one React update per 100ms while sweeping; always one at the end), and `data-anwyn-state` (via that state). Return `shown !== target`.
- **Scrubbing (pointer)**, listeners on the svg in the mount effect:
  - Mouse: `pointermove` with no buttons pressed scrubs: `f = clamp((clientX − rect.left) / rect.width)`, `target = lerp(day.from, day.to, f)`; `pointerleave` returns to live. (`rect` cached on `pointerenter` and refreshed via `subscribeScrollFrame` while the pointer is over the dial.)
  - Touch and pen: `pointerdown` starts (capture the pointer, scrub to the point); `pointermove` scrubs; `pointerup`, `pointercancel` (the browser took a vertical swipe) return to live.
  - Mouse press-and-drag works the same as hover.
- **Return to live**: `target = fixed ?? Date.now()`, `data-anwyn-live` set when the loop lands.
- **Keyboard** on the svg (`keydown`), only after mount:

  | Key | Effect |
  |---|---|
  | → / ↑ | +15 minutes (Shift: +60) |
  | ← / ↓ | −15 minutes (Shift: −60) |
  | Page Up / Page Down | +3 / −3 hours |
  | Home | sunrise (or local 00:00 if there isn't one today) |
  | End | sunset (or 23:59) |
  | Escape | back to live |

  Steps start from the current `target`, are clamped to `[day.start, day.end − 60000]`, and `preventDefault()` is called for these keys only. `blur` returns to live.
- **Theme**: the dial is CSS-coloured; no colour reading in JS.
- Cleanup: dispose loop, clear the clock, stop observers, remove listeners, unsubscribe the scroll frame.

## 11. Interaction summary

| Input | Result |
|---|---|
| Nothing | The real shadow for now; it creeps every 30s. |
| Mouse across the dial | Left edge = 45 min before sunrise, right edge = 45 min after sunset; the shadow sweeps to follow. Leave: eases back to now. |
| Touch: sideways drag | Scrubs; vertical swipes scroll the page; lift: back to now. |
| Keyboard | §10 table. |

## 12. Reduced motion (designed still state)

The dial shows the honest present: the real shadow for now, today's hour marks and the day curve, the night veil if it's dark. It still keeps time (the shadow steps every 30 seconds: that's information, not decoration). Scrubbing and keys jump straight to the chosen time with no sweep.

## 13. Performance budget

- Idle: zero frames; one timer every 30s while visible.
- Sweeping (scrub or return): under 0.3ms JS per frame: one sun position, one short path string, a few attribute writes. React re-renders at most 10/s while sweeping (for the caption).
- Day data: about 150 sun positions plus 24 rise/set bisections, once per day per instance (well under 5ms).

## 14. Edge cases

- Polar day / night (Longyearbyen): no rise/set; scrub range is the whole day; Home/End go to 00:00/23:59; polar night shows the veil all day and no curve or hours.
- Sun up across midnight (near polar summer): curve and range cover the whole day.
- DST change days: hours come from wall-clock times (`zone.at`), so a skipped hour has no mark (the `zone.minutes` check above) and a repeated hour is marked once, at its first occurrence (`at` returns the earlier of the two). The local day is 23 or 25 hours long; `sunDay`, the curve, the scrub range and the keyboard clamp all use `[day.start, day.end)`, so they cover it exactly. Hour marks are keyed by `h`, not by label.
- Invalid zone → mean solar time (§2), the dial still correct for the sun.
- Equator at equinox noon: sun almost overhead: shadow under the pin (length ~0) — draw nothing when `len < 1`.
- `time` prop: no clock; scrubbing returns to it; changing it re-runs the mount effect.
- Zero size: SVG scales; nothing special.
- SSR: no time in render (§3); the caption reserves the time's width.
- Two dials for different places → independent zones and clocks.

## 15. Docs page (`apps/docs/app/sundial/page.tsx`)

- Header "Sundial"; lead: "The real sun's shadow for a place on Earth, right now. The hour marks are where today's shadow falls each hour. Move across the dial to run through the day."
- Hero: `<Sundial latitude={27.7172} longitude={85.324} timeZone="Asia/Kathmandu" place="Kathmandu" className="mx-auto mt-10" />` plus `import "anwyn/sundial.css"`.
- Blueprint caption: "A vertical pin of height h casts a shadow h / tan(altitude) long, pointing away from the sun's azimuth. Today's hours are marked where that shadow falls."
- What it does: the astronomy in plain words (position from the date and place; rise and set when the sun's centre is 0.833° below the horizon); why the marks move with the seasons; night and polar days.
- Second demo: a row of three small dials (`className="max-w-[14rem]"`): London (51.5074, −0.1278, "Europe/London"), Longyearbyen (78.2232, 15.6267, "Arctic/Longyearbyen"), Sydney (−33.8688, 151.2093, "Australia/Sydney").
- Usage: basic; a fixed moment (`time={Date.UTC(2026, 5, 21, 6, 0)}`); 24-hour (`hourCycle="h23"`); custom caption (`caption={(m) => m.live ? \`${m.formatted} now\` : m.formatted}`); `caption={false}`.
- Props table (and the `SundialMoment` fields), variables table, accessibility (slider, keys, value text examples), reduced motion, notes: "The time is read only after the page loads, so server HTML has the dial without its shadow." and "Accurate to about a minute for sunrise and sunset; it doesn't account for hills or buildings."

## 16. Tests

`sun.node.test.ts`: every row of the §6 table, with its tolerance. Build local instants with the zone helper (`const z = makeZone(tz, lon); const start = z.dayStart(Date.UTC(y, m - 1, d, 12)); z.at(start, minutes)`), get rise and set from `sunDay(start, z.dayEnd(start), lat, lon)` and compare them in UTC ms with the table's local time converted the same way (`z.at(start, h * 60 + m) + s * 1000` for hh:mm:ss), and get the extremes by sampling `sunPosition` every minute over `[start, z.dayEnd(start))`. Plus: `sunPosition` returns the same object it was given (no allocation); azimuth always in [0, 2π).

`zone.node.test.ts`:
- `makeZone("Asia/Kathmandu", 85.3).offset(Date.UTC(2026, 11, 21))` = 345.
- London: offset 0 on 2026-01-15, 60 on 2026-07-01.
- `dayStart` for London 2026-03-29 13:00 UTC = 2026-03-29 00:00 UTC (the DST start day begins in GMT); `dayEnd` of it = 2026-03-29 23:00 UTC.
- `at(start, 600)` on that day = 09:00 UTC (10:00 BST).
- `minutes` at Kathmandu 2026-12-21 06:15 UTC = 12:00 local = 720.
- `makeZone("Nowhere/Nope", 90)`: `valid` false, offset 360.
- London 2026-03-29 (clocks forward): `dayEnd(start) − start` = 23 h exactly; `at(start, 60)` = 2026-03-29 00:00 UTC, and `minutes` of that = 0, not 60 (01:00 doesn't exist that day); `at(start, 120)` = 01:00 UTC (02:00 BST).
- London 2026-10-25 (clocks back): `dayStart(Date.UTC(2026, 9, 25, 13))` = 2026-10-24 23:00 UTC; `dayEnd` of it = 2026-10-26 00:00 UTC (25 h); `at(start, 60)` = 2026-10-25 00:00 UTC (the first 01:00); `at(start, 120)` = 02:00 UTC (02:00 GMT).

`dial.node.test.ts`:
- `shadowLength(17 × DEG)` ≈ 158 (capped at REACH); `shadowLength(45 × DEG)` ≈ 49.
- `shadowPath(-0.1, 0)` = ""; for az = 180° (sun due south), the tip's y is negative (shadow points north, up).
- `compass(0)` "north", `compass(225)` "south-west", `compass(359)` "north".
- `wallHours`: London 2026-03-29 → 24 entries, entry 1 is NaN, the other 23 finite and increasing; London 2026-10-25 → 24 finite increasing entries, entry 1 = 2026-10-25 00:00 UTC, entry 2 = 02:00 UTC; Kathmandu 2026-12-21 → entry h = 2026-12-20 18:15 UTC + h hours.
- `dialDay` Kathmandu 2026-12-21: hours with marks are 7..17 (altitude +1.15° at 07:00 and +1.79° at 17:00; −10.97° at 06:00); the 12:00 mark points within 1° of north; `sun.sunrise` and `sun.sunset` as in §6 (± 60 s); `from` = sunrise − 45 min, `to` = sunset + 45 min.
- `dialDay` Sydney 2026-12-21: the 13:00 mark points within 10° of south (the sun's azimuth then is 351.2°, so the shadow's bearing is 171.2°): its `x2` is near 0 and `y2` > 0.
- `dialDay` London 2026-03-29: `end − start` = 23 h; no mark has `hour` 1; sunrise and sunset as in §6.
- `dialDay` Longyearbyen 2026-12-21 and Tromsø 2026-12-21: no hours, curve "", `sun.polar` "night", range the whole day (`from` = start, `to` = end − 60000). Tromsø and Longyearbyen 2026-06-21: `sun.polar` "day", sunrise and sunset null, 24 hour marks (every hour has the sun up), range the whole day.

`sundial.ssr.test.tsx`: renders `role="img"` with "Sundial for Kathmandu", no shadow path, no hours, `data-anwyn-state="pending"`, caption contains "Kathmandu"; identical twice; no `Date.now` needed (stub `Date.now` to throw during the render and it still passes).

`sundial.dom.test.tsx` (fix the clock: stub `Date.now` to 2026-12-21 09:15 UTC = 15:00 Kathmandu):
- After mount: `getByRole("slider", { name: "Sundial for Kathmandu" })`, `aria-valuenow="900"`, valuetext starts "3:00 PM. The sun is 23° up, in the south-west." (en-US locale passed explicitly).
- Shadow path non-empty; state `day`; `data-anwyn-live` present.
- ArrowRight → after `frames.run(120)`, valuenow 915; Shift+ArrowRight → 975; End → valuenow = sunset minutes (1033 ± 1: sunset is 17:13:17 and valuenow counts whole minutes); Escape → back to 900 after frames; Home → 409 ± 1 (sunrise 06:49:58).
- Polar: Longyearbyen props: state `night` (veil opacity 1), valuetext "… The sun stays down all day today."
- `time` prop given: no timer pending after mount.
- Invalid zone: one warning, offset fallback used (valuetext still formed).
- Reduced motion: key press changes valuenow without needing frames (jump).
- `caption={false}`: no figcaption. Function caption receives a moment with `live` true.
- Unmount → `assertClean()` (clock cleared); StrictMode.

`test/browser/sundial.browser.test.ts`:
- Mount default; state is `day`, `twilight` or `night` (depends on the real time; assert one of them) and no errors.
- Mount with a fixed `time` at Kathmandu 15:00 on 2026-12-21: the shadow points north-east (away from the south-west sun, azimuth 224.5°), so the shadow path's bounding-box centre is up and to the right of the pin's centre: assert `bbox.x + bbox.width / 2 > pinX` and `bbox.y + bbox.height / 2 < pinY`.
- Hover from left to right edge in 10 steps: frames > 0; the shadow path changes; leave: back to the fixed time after 1.5s, then frames = 0.
- Keyboard focus, ArrowRight ×4: valuenow + 60.
- Reduced motion: frames = 0 over 1s; ArrowRight still changes valuenow.
- Dark: computed `--anwyn-sundial-face-hi` = `#45423b`.
- Container 240px wide: minor hour labels have `display: none`.

## 17. Acceptance checklist

- [ ] Correct sun: matches the §6 table; Kathmandu afternoon shadow points north-east; southern-hemisphere noon shadow points south.
- [ ] Hour marks sit where the shadow falls each hour today, with numbers in the place's local time and the visitor's locale; the day curve passes through the hour dots.
- [ ] The shadow is soft, tapers to a rounded tip, lengthens and fades toward sunset; the pin's highlight and the stone's light lean toward the sun.
- [ ] Night: a calm cool dusk over the dial, no shadow, caption with the sunrise time; polar days handled.
- [ ] Scrubbing with mouse, touch and keyboard; returns smoothly to now; never traps vertical scroll.
- [ ] No hydration warnings; no time read during render; first paint is the dial without its shadow.
- [ ] Idle: zero frames; a 30s timer only while visible.
- [ ] Reduced motion: honest still dial that still keeps time; jumps instead of sweeps.
- [ ] Light and dark both calm and legible (hour numbers ≥ 4.5:1).
- [ ] Tests pass; no `any`; no colour literals in TSX.
