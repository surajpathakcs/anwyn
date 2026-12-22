# Develop

Entry `anwyn/develop` · component `Develop` · stylesheet `anwyn/develop.css` · class prefix `anwyn-develop` · variables `--anwyn-develop-*`.
Read `CONVENTIONS.md` and `FOUNDATION.md` §1 first. You own `packages/anwyn/src/develop/**`, `packages/anwyn/test/browser/develop.browser.test.ts` and `apps/docs/app/develop/**`. Touch nothing else.

## 1. Feel

A few instant photos lying on a table, just out of the camera. When you reach them they are still a flat murky teal, and one after another they develop the way real instant film does: the shadows come up first in cool blue-green, then the mid-tones, and the warm colours arrive last, over about eight seconds each. They are objects. You can pick one up (it lifts a little, its shadow grows), carry it, and if you let go while moving it slides across the table, turning slightly, and comes to rest. Drag one by its corner and it swings so the corner leads, as paper does. Nothing bounces off the walls with a boing; the edge of the table simply stops it. Everything is the user's own photos and their own handwriting-like captions.

## 2. Public API

```ts
import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

/** One photo on the table. */
export interface DevelopPhoto {
  /** The picture. Any URL an <img> can load (no CORS needed). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if the caption says it all. */
  alt: string;
  /** Written on the white strip under the picture. Keep it short: one or two lines. */
  caption?: string;
  /** A stable identity, so adding or reordering photos keeps each one's place and development. Default: `src`. */
  id?: string;
  /** Passed to the <img>. */
  srcSet?: string;
  /** Passed to the <img>. Default "(max-width: 640px) 45vw, 14rem". */
  sizes?: string;
  /** Which part of the picture stays in the square window, as [x, y] from 0 to 1 (like object-position). Default [0.5, 0.5]. */
  focus?: readonly [number, number];
}

/** Words read to screen-reader users. Override them to translate. */
export interface DevelopLabels {
  /** Read after each photo's name. Default "Press Enter to pick it up. Then arrow keys move it, R turns it, Enter puts it down, Escape puts it back." */
  hint?: string;
  /** Announced when a photo is picked up with the keyboard. Default (name) => `Picked up ${name}.` */
  pickedUp?: (name: string) => string;
  /** Announced when it's put down. Default (name) => `Put down ${name}.` */
  putDown?: (name: string) => string;
  /** Announced when Escape puts it back. Default (name) => `Put ${name} back.` */
  putBack?: (name: string) => string;
  /** Name for a photo with no alt and no caption. Default (index, count) => `Photo ${index + 1} of ${count}`. */
  untitled?: (index: number, count: number) => string;
}

export interface DevelopProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** The photos, in reading order. Each develops when it comes into view, one after another. */
  photos: readonly DevelopPhoto[];
  /** How long one photo takes to develop, in milliseconds, 0 to 60000. 0 shows them developed. Default 8000. */
  duration?: number;
  /** Changes how the photos are strewn (their small offsets and tilts). Same seed, same table. Default 1. */
  seed?: number;
  /** What a drag on a photo does on touch screens. "scroll": vertical swipes scroll the page; a sideways drag or a long press picks the photo up. "drag": any drag on a photo picks it up (the page doesn't scroll from swipes that start on a photo). Default "scroll". */
  touch?: "scroll" | "drag";
  /** Which palette the photo paper and shadows use. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Screen-reader words. Each one you leave out keeps its default. */
  labels?: DevelopLabels;
}

/** Instant photos on a table that develop as they come into view. Pick one up and toss it. */
export function Develop(props: DevelopProps): React.ReactElement;
```

Clamping: `duration` to [0, 60000] (non-finite → 8000); `seed` any finite number (non-finite → 1); each `focus` value to [0, 1]. Duplicate `id`s (or duplicate `src`s without ids): `warnOnce("develop-id", "Develop: two photos share the id \"…\"; give each photo a unique id.")` and the later one gets `id + "#" + index` internally.

## 3. DOM

```html
<div class="anwyn-develop {className}" data-anwyn-theme="auto" data-anwyn-state="latent" data-anwyn-touch="scroll" style="{style}" {...rest} ref>
  <ul class="anwyn-develop-table" role="list">
    <li class="anwyn-develop-slot" style="--anwyn-develop-jx: 3.1%; --anwyn-develop-jy: -2.4%; --anwyn-develop-r: -4.2deg">
      <button type="button" class="anwyn-develop-photo" data-anwyn-index="0" data-anwyn-film="latent" aria-pressed="false" aria-describedby="{uid}-hint">
        <span class="anwyn-develop-window">
          <img class="anwyn-develop-img" src alt srcset sizes loading="lazy" decoding="async" draggable="false" style="object-position: 50% 50%" />
        </span>
        <span class="anwyn-develop-caption"><span class="anwyn-develop-caption-text">the fjord, early</span></span>
      </button>
    </li>
    ...
  </ul>
  <span id="{uid}-hint" style="{srOnly}">Press Enter to pick it up. ...</span>
  <span aria-live="polite" style="{srOnly}"></span>
  <svg class="anwyn-develop-defs" aria-hidden="true" focusable="false" width="0" height="0">
    <filter id="{uid}-f0" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1">
      <feComponentTransfer>
        <feFuncR type="gamma" amplitude="0" exponent="2.2" offset="0" />
        <feFuncG type="gamma" amplitude="0" exponent="2.2" offset="0" />
        <feFuncB type="gamma" amplitude="0" exponent="2.2" offset="0" />
      </feComponentTransfer>
    </filter>
    ...one per photo
  </svg>
</div>
```

- `uid` from `useDomId("anwyn-develop")`.
- The caption `<span>` is rendered only when `caption` is a non-empty string. The white strip is there either way (it's part of the photo).
- If a photo has `alt === ""` and no caption, its button gets `aria-label={labels.untitled(i, n)}`; otherwise no `aria-label` (the name comes from the img alt and the caption text).
- The jitter variables on each `<li>` come from `scatter()` (§6) and are rendered on the server (deterministic).
- The `<svg>` is positioned absolutely with zero size (CSS) so it takes no space.
- Root `data-anwyn-state`: `latent` (nothing has started developing), `developing` (at least one is developing or queued), `developed` (every photo developed or failed), `still` (reduced motion: all shown developed, no motion).
- Per photo `data-anwyn-film`: `latent`, `developing`, `developed`, `error` (image failed). Per photo `data-anwyn-held` present while held (pointer or keyboard).
- The root is **not** focusable and has no role; the list and buttons carry the semantics.

## 4. Stylesheet (`develop.css`, complete)

```css
/*
 * Anwyn · Develop. Instant photos on a table.
 * Layout is plain flex-wrap; each photo is nudged by its seeded jitter (in % of its own size) and,
 * once moved, by a transform written from JS. Development is an SVG filter per photo, removed when done.
 */
@import "../internal/theme.css";

:where(.anwyn-develop) {
  --anwyn-develop-size: clamp(8.5rem, 30%, 13.5rem);
  --anwyn-develop-gap: 1rem;
  --anwyn-develop-pad: 1.5rem;
  --anwyn-develop-table: transparent;
  --anwyn-develop-paper: #fbfaf6;
  --anwyn-develop-latent: rgb(48 64 66);
  --anwyn-develop-ink: #3b3a36;
  --anwyn-develop-caption-font: inherit;
  --anwyn-develop-shadow: 0 1px 1.5px rgb(0 0 0 / 0.16), 0 6px 14px -6px rgb(0 0 0 / 0.28);
  --anwyn-develop-shadow-held: 0 2px 4px rgb(0 0 0 / 0.12), 0 24px 40px -14px rgb(0 0 0 / 0.4);
  --anwyn-develop-ring: currentColor;
  @variant anwyn-dark {
    --anwyn-develop-paper: #e9e6de;
    --anwyn-develop-shadow: 0 1px 2px rgb(0 0 0 / 0.4), 0 8px 18px -6px rgb(0 0 0 / 0.6);
    --anwyn-develop-shadow-held: 0 2px 5px rgb(0 0 0 / 0.35), 0 28px 44px -14px rgb(0 0 0 / 0.7);
  }
}

.anwyn-develop {
  position: relative;
  display: block;
  isolation: isolate;
  padding: var(--anwyn-develop-pad);
  background: var(--anwyn-develop-table);
}

.anwyn-develop-table {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: flex-start;
  gap: var(--anwyn-develop-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.anwyn-develop-slot {
  flex: 0 0 auto;
  width: var(--anwyn-develop-size);
  margin: 0;
  padding: 0;
}

.anwyn-develop-photo {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  /* Real instant-film proportions: 88 wide, borders 4.5 at the sides, 6 on top, 22 below. */
  padding: 6.818% 5.114% 0;
  border: 0;
  border-radius: 1.5px;
  background: var(--anwyn-develop-paper);
  box-shadow: var(--anwyn-develop-shadow);
  color: var(--anwyn-develop-ink);
  font: inherit;
  text-align: center;
  cursor: grab;
  container-type: inline-size;
  transform: translate(var(--anwyn-develop-jx, 0%), var(--anwyn-develop-jy, 0%)) rotate(var(--anwyn-develop-r, 0deg));
  transform-origin: 50% 50%;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow 220ms ease;
}

.anwyn-develop[data-anwyn-touch="drag"] .anwyn-develop-photo {
  touch-action: none;
}

.anwyn-develop-photo[data-anwyn-held] {
  box-shadow: var(--anwyn-develop-shadow-held);
  cursor: grabbing;
}

.anwyn-develop-photo:focus-visible {
  outline: 2px solid var(--anwyn-develop-ring);
  outline-offset: 4px;
}

.anwyn-develop-window {
  display: block;
  aspect-ratio: 1;
  overflow: hidden;
  background: var(--anwyn-develop-latent);
  /* The faint inner edge where the image meets the frame on real film. */
  box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.18);
}

.anwyn-develop-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

.anwyn-develop-photo[data-anwyn-film="latent"] .anwyn-develop-img {
  opacity: 0;
}

.anwyn-develop-caption {
  display: grid;
  place-items: center;
  box-sizing: border-box;
  aspect-ratio: 79 / 22;
  overflow: hidden;
  padding: 0 4%;
  font-family: var(--anwyn-develop-caption-font);
  font-size: clamp(10px, 8.5cqi, 15px);
  line-height: 1.15;
}

/* Two lines at most; the outer span centres, this one clamps. */
.anwyn-develop-caption-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
}

.anwyn-develop-defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}

@media (scripting: none) {
  .anwyn-develop-photo[data-anwyn-film] .anwyn-develop-img {
    opacity: 1;
    filter: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .anwyn-develop-photo[data-anwyn-film] .anwyn-develop-img {
    opacity: 1;
    filter: none;
  }
  .anwyn-develop-photo {
    transition: none;
  }
}
```

(The inset hairline on the window and the shadows use black at low alpha: that is shading, not a colour choice; the shadows are variables, the hairline is fixed on purpose.)

Variables (docs table, light / dark):

| Variable | Light | Dark | Sets |
|---|---|---|---|
| `--anwyn-develop-size` | `clamp(8.5rem, 30%, 13.5rem)` | same | photo width (% of the table) |
| `--anwyn-develop-gap` | `1rem` | same | space between photos at rest |
| `--anwyn-develop-pad` | `1.5rem` | same | table padding, the room around the photos at rest (tossed photos may slide into it, never off the table) |
| `--anwyn-develop-table` | `transparent` | same | table surface |
| `--anwyn-develop-paper` | `#fbfaf6` | `#e9e6de` | the photo's white frame |
| `--anwyn-develop-latent` | `rgb(48 64 66)` | same | undeveloped film colour (the chemistry; read by JS) |
| `--anwyn-develop-ink` | `#3b3a36` | same | caption ink |
| `--anwyn-develop-caption-font` | `inherit` | same | caption font (a handwriting face suits it) |
| `--anwyn-develop-shadow` | see CSS | see CSS | shadow at rest |
| `--anwyn-develop-shadow-held` | see CSS | see CSS | shadow when lifted |
| `--anwyn-develop-ring` | `currentColor` | same | focus ring |

## 5. Files

```
src/develop/index.tsx          component, rendering, lifecycle, events
src/develop/film.ts            development curves and filter parameters (pure)
src/develop/toss.ts            drag swing, release, slide physics, bounds (pure)
src/develop/scatter.ts         seeded jitter per photo (pure)
src/develop/develop.css
src/develop/film.node.test.ts
src/develop/toss.node.test.ts
src/develop/scatter.node.test.ts
src/develop/develop.ssr.test.tsx
src/develop/develop.dom.test.tsx
```

## 6. Strewn layout (`scatter.ts`)

The photos sit in an ordinary centred flex-wrap (any count, any width: rows wrap, the table grows in height). Each one is nudged by a seeded offset and tilt so the table looks strewn, not gridded. Keyed by the photo's identity so adding a photo never reshuffles the others.

```ts
import { hash32, mulberry32 } from "../internal/math";

export interface Jitter {
  /** Offsets in % of the photo's own width/height. */
  jx: number;
  jy: number;
  /** Tilt in degrees. */
  rot: number;
}

export function scatter(seed: number, key: string): Jitter {
  const rand = mulberry32(hash32(`${seed}:${key}`));
  const jx = (rand() * 2 - 1) * 8;
  const jy = (rand() * 2 - 1) * 6;
  const sign = rand() < 0.5 ? -1 : 1;
  const rot = sign * (1.2 + rand() * 5.3); // 1.2° to 6.5°, never square to the table
  return { jx: round2(jx), jy: round2(jy), rot: round2(rot) };
}

const round2 = (x: number): number => Math.round(x * 100) / 100;
```

The layout must be identical on the server and in the browser, so nothing jumps when React hydrates: `scatter` is the only source of variation, and it is a pure function of `seed` and the photo's identity. No `Math.random()`, `Date.now()`, `new Date()`, `crypto` or layout reads anywhere in render or in `useMemo` (CONVENTIONS §7.2; Next 16 with Cache Components refuses to prerender a component that does). `Math.random()` is not used by this piece at all, not even in effects. Rounded to two decimals so the server and client strings are identical. Written on each `<li>` as `--anwyn-develop-jx: ${jx}%`, `--anwyn-develop-jy: ${jy}%`, `--anwyn-develop-r: ${rot}deg`, and kept in an array for JS (computed in render with `useMemo` on `[photos, seed]`).

## 7. Development (`film.ts`)

Instant film starts as a dark teal opacifier. As the chemistry works, the opacifier clears and the dyes come up: blue first (the picture looks cold and cyan), then green, then red (warmth arrives last). Shadows come up before highlights, which a falling gamma does.

Per channel c, at progress u (0..1) through `duration`:

```
k_c(u) = easeInOutSine(clamp((u − δ_c) / σ_c))       how much of the real image is there
γ(u)   = 1 + 1.2 · (1 − easeOutCubic(u))             2.2 → 1: mid-tones lift late
out_c  = k_c · in_c ^ γ + base_c · (1 − k_c)        base = the latent colour, 0..1
```

| Channel | δ (delay) | σ (span) | done at |
|---|---|---|---|
| Blue | 0 | 0.55 | 0.55 |
| Green | 0.10 | 0.60 | 0.70 |
| Red | 0.22 | 0.68 | 0.90 |

That is exactly an SVG `feComponentTransfer` gamma function per channel (`amplitude · C^exponent + offset`) with amplitude = k, exponent = γ, offset = base·(1 − k), in sRGB (`color-interpolation-filters="sRGB"`, so the numbers mean what they say).

```ts
import { clamp, easeInOutSine, easeOutCubic } from "../internal/math";

export const CHANNELS = [
  [0.22, 0.68], // R: delay, span
  [0.1, 0.6], // G
  [0, 0.55], // B
] as const;

export const channelK = (u: number, delay: number, span: number): number => easeInOutSine(clamp((u - delay) / span));
export const filmGamma = (u: number): number => 1 + 1.2 * (1 - easeOutCubic(clamp(u)));

/**
 * Filter parameters at progress u for a latent colour (r, g, b in 0..1).
 * Writes [ampR, expR, offR, ampG, expG, offG, ampB, expB, offB] into `out`.
 */
export function filmParams(u: number, r: number, g: number, b: number, out: Float32Array): void {
  const gamma = filmGamma(u);
  const base0 = r, base1 = g, base2 = b;
  let k = channelK(u, CHANNELS[0][0], CHANNELS[0][1]);
  out[0] = k; out[1] = gamma; out[2] = base0 * (1 - k);
  k = channelK(u, CHANNELS[1][0], CHANNELS[1][1]);
  out[3] = k; out[4] = gamma; out[5] = base1 * (1 - k);
  k = channelK(u, CHANNELS[2][0], CHANNELS[2][1]);
  out[6] = k; out[7] = gamma; out[8] = base2 * (1 - k);
}
```

Writing to the filter without allocating: keep, per photo, the three `SVGFEFuncXElement`s (queried once in the effect: `filter.querySelector("feFuncR")` etc., typed `SVGComponentTransferFunctionElement`) and set `fn.amplitude.baseVal = out[0]`, `fn.exponent.baseVal = out[1]`, `fn.offset.baseVal = out[2]`. These are `SVGAnimatedNumber`s: no strings, no allocations.

The latent colour: `readCssColours(root, ["--anwyn-develop-latent"])` once in the main effect and again when the resolved scheme changes; bytes ÷ 255. If null (jsdom), use (48, 64, 66) / 255 from a `colours.ts` constant `LATENT_FALLBACK = [48, 64, 66] as const` (documented as the default).

### 7.1 Queue

- One `IntersectionObserver` for all photo buttons, created in the main effect, `threshold: [0, 0.6]`. A photo is **seen** when `entry.intersectionRatio >= 0.6`, or when `entry.isIntersecting && entry.intersectionRect.height >= 0.5 * (entry.rootBounds?.height ?? Infinity)` (a photo taller than the viewport). On seen: unobserve it and enqueue it.
- Enqueue (effect scope; `sinceStart` = seconds since the most recent photo started, advanced by dt in the loop, starting at `Infinity`):
  ```ts
  function enqueue(i: number): void {
    let tail = -1;
    for (let j = 0; j < n; j++) if (film[j] === QUEUED && wait[j] > tail) tail = wait[j];
    wait[i] = tail >= 0 ? tail + 0.7 : Math.max(0, 0.7 - sinceStart);
    film[i] = QUEUED; // still shows latent
    loop.wake();
  }
  // when a queued photo's wait reaches 0: start it and set sinceStart = 0
  ```
  Photos seen in the same callback are enqueued in DOM order. Result: they start one by one, 0.7s apart, never all at once, and a photo seen long after the previous one starts at once.
- Each photo has `wait` (s) and `age` (s, from its start). In the loop step: `if (wait > 0) wait -= dt; else age += dt`; u = `age / (duration / 1000)`. Time advances only while the loop runs, so development pauses offscreen and in hidden tabs and continues when you come back (createLoop pauses; no wall-clock jumps).
- On start (wait reaches 0): set `img.style.filter = "url(#{uid}-f{i})"`, write the u = 0 parameters, then set `data-anwyn-film="developing"` in the same frame (the img's `opacity: 0` rule stops applying, and it shows exactly the latent colour, so nothing flickers).
- Filter writes are throttled to 30 Hz (`filmAcc += dt; if (filmAcc >= 1/30) { filmAcc = 0; write all developing }`): development is slow and this halves the cost when many develop together.
- On u ≥ 1: `img.style.filter = ""`, `data-anwyn-film="developed"`. Its filter element stays (harmless) until unmount.
- `duration === 0`: nothing is queued; every photo renders `data-anwyn-film="developed"` from the server on, no filter is ever applied.
- If the img hasn't loaded when its turn comes, development still runs (the filter applies once it paints; the window shows the latent colour until then). If it errors, `data-anwyn-film="error"` (img visible, opacity 1, no filter), and it's skipped.
- Root state: `still` if reduced motion; else `developed` when every photo is `developed` or `error`; else `developing` if any photo has been queued; else `latent`. Updated through React state only when the word changes.

## 8. Moving photos (`toss.ts`)

Everything in table pixels (the root's padding box, origin top-left), angles in degrees, per-second units, stepped at a fixed 60 Hz (`createFixedStep`).

```ts
export const FRICTION = 1800; // px/s², sliding friction
export const DRAG = 1.2; // 1/s, extra slowing proportional to speed
export const SPIN_FRICTION = 240; // deg/s²
export const SPIN_DRAG = 3; // 1/s
export const RESTITUTION = 0.35; // fraction of speed kept off the table's edge
export const MAX_THROW = 3000; // px/s
export const MAX_SPIN = 360; // deg/s
export const SWING = 0.15; // how readily a dragged photo turns to let its grab point lead
export const REST_SPEED = 4; // px/s
export const REST_SPIN = 3; // deg/s
export const KEEP_IN = 0.5; // a photo's centre stays this fraction of its size inside the table: the whole photo stays on it

/** A photo's motion. x, y: its centre in table px. rot: total tilt in degrees. */
export interface Body {
  x: number;
  y: number;
  rot: number;
  vx: number;
  vy: number;
  spin: number;
}

/** Where a photo's centre may be. */
export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function boundsFor(tableW: number, tableH: number, w: number, h: number, out: Bounds): void {
  const mx = w * KEEP_IN, my = h * KEEP_IN;
  out.minX = Math.min(mx, tableW / 2);
  out.maxX = Math.max(tableW - mx, tableW / 2);
  out.minY = Math.min(my, tableH / 2);
  out.maxY = Math.max(tableH - my, tableH / 2);
}

/**
 * How fast (deg/s) a photo dragged at a point turns. (rx, ry): grab point minus centre, screen axes.
 * (vx, vy): pointer velocity, px/s. A grab near the centre (inside `arm`) doesn't turn it.
 * Positive = clockwise on screen. The grab point turns to lead the motion, as paper does.
 */
export function swing(rx: number, ry: number, vx: number, vy: number, arm: number): number {
  const r2 = rx * rx + ry * ry;
  if (r2 < arm * arm) return 0;
  const w = ((SWING * (rx * vy - ry * vx)) / r2) * (180 / Math.PI);
  return w < -MAX_SPIN ? -MAX_SPIN : w > MAX_SPIN ? MAX_SPIN : w;
}

/** One fixed step of a released photo sliding on the table. Returns true while it still moves. */
export function slide(b: Body, box: Bounds, h: number): boolean {
  const s = Math.hypot(b.vx, b.vy);
  if (s > 0) {
    const k = Math.max(0, s - (FRICTION + DRAG * s) * h) / s;
    b.vx *= k;
    b.vy *= k;
  }
  const w = Math.abs(b.spin);
  if (w > 0) b.spin *= Math.max(0, w - (SPIN_FRICTION + SPIN_DRAG * w) * h) / w;
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.rot += b.spin * h;
  if (b.x < box.minX) { b.x = box.minX; if (b.vx < 0) b.vx = -b.vx * RESTITUTION; b.spin *= 0.7; }
  else if (b.x > box.maxX) { b.x = box.maxX; if (b.vx > 0) b.vx = -b.vx * RESTITUTION; b.spin *= 0.7; }
  if (b.y < box.minY) { b.y = box.minY; if (b.vy < 0) b.vy = -b.vy * RESTITUTION; b.spin *= 0.7; }
  else if (b.y > box.maxY) { b.y = box.maxY; if (b.vy > 0) b.vy = -b.vy * RESTITUTION; b.spin *= 0.7; }
  if (Math.hypot(b.vx, b.vy) > REST_SPEED || Math.abs(b.spin) > REST_SPIN) return true;
  b.vx = 0;
  b.vy = 0;
  b.spin = 0;
  return false;
}

/** Clamps a throw to MAX_THROW, keeping its direction. */
export function clampThrow(b: Body): void {
  const s = Math.hypot(b.vx, b.vy);
  if (s > MAX_THROW) {
    b.vx *= MAX_THROW / s;
    b.vy *= MAX_THROW / s;
  }
}
```

Check of the numbers (and a test): a throw at 1500 px/s slides about 383px and stops after about 0.58s; a gentle 600 px/s flick slides about 80px. (Solving dv/dt = −(1800 + 1.2v): v(t) = (v₀ + 1500)e^(−1.2t) − 1500.)

### 8.1 Geometry per photo (cached, effect scope)

Table coordinates are the root's padding box. The table size is `root.clientWidth × root.clientHeight`; a pointer maps into it as `clientX − rect.left − root.clientLeft`, `clientY − rect.top − root.clientTop` (`rect` = the root's cached bounding rect).

For photo i:
- `homeX[i] = button.offsetLeft + button.offsetWidth / 2`, `homeY[i] = button.offsetTop + button.offsetHeight / 2`: the centre of its untransformed button. The button's `offsetParent` is the root (the nearest positioned ancestor; the `<li>` is not positioned), and offsets ignore transforms, which is what we want.
- `w[i], h[i]` = `button.offsetWidth`, `button.offsetHeight`.
- `jx[i] = jitter.jx / 100 * w[i]`, `jy[i] = jitter.jy / 100 * h[i]` (px); `baseRot[i]` = the jitter tilt.
- Bounds use the photo's turned bounding box: `boundsFor(tableW, tableH, w·|cos| + h·|sin|, w·|sin| + h·|cos|, box)` at its current tilt (the target tilt for keyboard moves), so a spun photo's corners stay on the table too.
- The body's `x, y` is the photo's current centre. Never moved: `x = homeX + jx`, `y = homeY + jy`, `rot = baseRot`.

Refreshed (all photos) by a `ResizeObserver` on the root (one callback for any size change) and at the start of each pickup. After refreshing, each **moved** photo keeps its offset from its home (`x − homeX`, `y − homeY`) and is clamped into its new bounds; then rewritten.

The transform for a moved photo is written by JS (React only ever renders the CSS variables, never `transform`, so the two never fight):

```ts
// dx, dy include the jitter, because this replaces the CSS-variable transform.
el.style.transform = `translate(${r2(x - homeX)}px, ${r2(y - homeY)}px) rotate(${r2(rot)}deg) scale(${r2(1 + 0.045 * lift)})`;
// r2 = (v) => Math.round(v * 100) / 100
```

This is the one string per moving photo per frame. **Exception to CONVENTIONS §11.5**: a transform must be written as a string; at most one per moving photo per frame. Photos never moved keep the CSS-variable transform. A photo counts as moved from its first pickup on.

Moved photos also get `el.style.zIndex = String(++top)` on pickup (`top` starts at the photo count). The root's `isolation: isolate` keeps these z-indices inside the piece.

### 8.2 Pointer

Listeners on the root (delegation), added in the main effect in every mode, `still` included (direct manipulation still works under reduced motion; see §12): `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `lostpointercapture`. The photo is `event.target.closest(".anwyn-develop-photo")` inside this root; index from `data-anwyn-index`.

One photo at a time: ignore `pointerdown` while another pointer holds one. Ignore non-primary mouse buttons.

- **Mouse / pen** `pointerdown`: refresh the table rect (`root.getBoundingClientRect()` once per pickup, and on every scroll frame while held via `subscribeScrollFrame`, unsubscribed on release), `button.setPointerCapture(id)`, pick up at the pointer (below).
- **Touch**, `touch="drag"`: same as mouse.
- **Touch**, `touch="scroll"`: remember the start point and time; no pickup yet.
  - `pointermove` with movement ≥ 6px, more horizontal than vertical (`|dx| > |dy|`): pick up (the browser didn't take it: `pan-y` leaves horizontal moves to us).
  - A timer of 350ms from `pointerdown` with total movement < 8px: pick up (long press), and add a **non-passive** `touchmove` listener on the root that calls `preventDefault()` until this touch ends, so the page doesn't scroll while carrying. Remove it on release. Clear the timer on any release/cancel/move ≥ 8px.
  - `pointercancel` before pickup (the browser took a vertical swipe): forget it.
- **Pick up**: `held = i`, `data-anwyn-held` on the button, z-index to top, velocity sample ring cleared, body velocity 0; grab offset in the photo's own (unrotated) frame: `gx, gy = R(−rot) · (P − centre)`; `liftTarget = 1`; wake the loop.
- **pointermove** while held: push `(clientX, clientY, timeStamp)` into a preallocated ring of 6 samples (`Float64Array(18)`); store the latest pointer position. Nothing else (the loop does the work).
- **pointerup / pointercancel / lostpointercapture** while held: release (below).

The loop step while a photo is held (per frame, not fixed step):

```ts
// v: pointer velocity in px/s from the ring: newest minus the oldest sample within 80ms; 0 if the
// newest sample is older than 60ms (the pointer has stopped) or the span is under 8ms.
const spin = still ? 0 : swing(gxRot, gyRot, v.x, v.y, 0.15 * Math.min(w, h));   // gxRot/gyRot = R(rot)·(gx, gy)
b.rot += spin * dt;
// keep the grab point under the pointer: centre = P − R(rot)·(gx, gy)
b.x = px - (gx * cos - gy * sin);
b.y = py - (gx * sin + gy * cos);
clamp b.x, b.y into bounds
b.spin = spin; b.vx = v.x; b.vy = v.y;
```

(`cos`/`sin` of `rot·DEG` computed once per frame. `P` = pointer in table coordinates = client − cached table rect.)

**Release**: `held = −1`, remove `data-anwyn-held`, `liftTarget = 0`. If `still`, or the last sample is older than 60ms: velocity and spin 0. Else `clampThrow(b)` and keep `b.spin` (already clamped by `swing`). The loop then runs `slide` at the fixed step until it returns false.

### 8.3 Lift

`lift[i]` eases toward `liftTarget[i]` with `damp(lift, target, 18, dt)` (snaps when within 0.002); under reduced motion it jumps. Scale = `1 + 0.045 · lift`. The shadow change is the CSS transition on `[data-anwyn-held]`.

### 8.4 Keyboard

Handled on the root by delegation (`keydown`, `click`, `focusout`), events whose target is a photo button.

| Key (photo focused) | Not held | Held |
|---|---|---|
| Enter / Space | Pick up (announce `pickedUp(name)`) | Put down where it is (announce `putDown(name)`) |
| Arrow keys | Nothing (page scrolls as usual) | Move 16px (Shift: 64px) that way |
| R / Shift+R | Nothing | Turn 5° clockwise / anticlockwise |
| Escape | Nothing | Put back where it was when picked up (announce `putBack(name)`) |
| Tab / focus leaves | Normal | Put down where it is (no announcement) |

- Enter and Space arrive as a `click` with `event.detail === 0` (keyboard or assistive-tech activation); handle pickup/put-down there, not in `keydown`. Pointer clicks (`detail ≥ 1`) are ignored by the click handler (pointer events already handled them).
- Arrow, R and Escape are handled in `keydown` only while that photo is held: `preventDefault()` them. When not held, do nothing and do not prevent default.
- Keyboard pickup: `aria-pressed="true"`, `data-anwyn-held`, lift, z-index to top; remember `(x, y, rot)` for Escape. Keyboard moves set a target (`tx, ty, trot`, clamped into bounds) and the loop glides there with `damp(…, 22, dt)` (jump under reduced motion). Put down: `aria-pressed="false"`, lift to 0.
- Pointer pickups do **not** set `aria-pressed` (it describes the keyboard mode only).
- The live region's text is replaced each time (CONVENTIONS §5.5). `name` = caption, else alt, else `untitled(i, n)`.

### 8.5 The loop

One `createLoop({ target: root, step })` for the whole piece, one `createFixedStep()` for sliding. `step(dt)`:

1. Development: advance waits/ages; write filter parameters at 30 Hz; finish photos at u ≥ 1.
2. Held photo (pointer): follow the pointer as in §8.2.
3. Keyboard-held or gliding photos: damp toward the target.
4. `fixed.advance(dt, slideAll)`: `slideAll` (a stable function) steps every sliding photo.
5. Lift for every photo whose lift ≠ target.
6. Write the transform of every photo that changed this frame (a `dirty` Uint8Array).
7. Return true while anything is developing or queued, held, gliding, sliding or lifting.

All per-photo state in typed arrays sized to the photo count (`Float32Array` for x, y, rot, vx, vy, spin, lift, liftTarget, tx, ty, trot, wait, age; `Uint8Array` for flags: moved, sliding, gliding, film state), plus one `Body` and one `Bounds` scratch object reused for the physics calls (copy in, step, copy out). Rebuilt when the photo list changes; entries are carried over by id.

## 9. Lifecycle (`index.tsx`)

- `still = useReducedMotion()`, `scheme = useColorScheme(theme)`.
- Main effect, dependencies `[photoKeys, duration, still]` (`photoKeys` = the ids joined with "\n", so a new array with the same photos doesn't restart). It sets up: geometry + ResizeObserver, the IntersectionObserver queue (skipped when `still` or `duration === 0`), the loop, pointer/keyboard listeners, image `error` listeners (per img, `{ signal }` from one AbortController). Cleanup releases all, including a pending long-press timer and any non-passive `touchmove` listener, and clears inline `transform`, `zIndex` and `filter` styles it wrote.
- When `still`: no queue, no development (every photo `data-anwyn-film="developed"` set by the effect; CSS already showed them), state `still`. Dragging and keyboard moves work without inertia, swing or easing.
- Scheme effect `[scheme]`: re-read the latent colour.
- `labels` read through `useLatest`.
- React state: only the root state word. Everything else lives in the effect.

## 10. Interaction summary

| Input | Result |
|---|---|
| Photos scroll into view | Each develops over `duration`, starting 0.7s after the previous one. |
| Mouse down on a photo | It lifts (scale 1.045, deeper shadow) and comes to the top. |
| Drag | It follows the pointer exactly where you hold it; held off-centre it swings so that point leads. |
| Let go while moving | It slides on, turning a little, slows with friction and stops; the table's edge stops it with a soft knock (35% rebound). |
| Let go while still | It settles where it is. |
| Touch: sideways drag or long press | Picks it up (default `touch="scroll"`); vertical swipes scroll the page. |
| Keyboard | See §8.4. |

## 11. Screen readers

- The list: "list, 5 items". Each photo: "{alt} {caption}, toggle button, not pressed. Press Enter to pick it up. Then arrow keys move it, R turns it, Enter puts it down, Escape puts it back." (exact wording depends on the reader; the parts are: name from the img alt and caption, role button, `aria-pressed`, the description).
- On keyboard pickup: live region "Picked up {name}."; put down: "Put down {name}."; Escape: "Put {name} back."
- Development is not announced (the alt text is the content from the start).
- The `<svg>` of filters is hidden.

## 12. Reduced motion (designed still state)

The photos lie on the table already developed, strewn at their seeded offsets and tilts, each with its resting shadow: a still life of prints. Nothing develops, nothing slides. Picking a photo up and dragging it still works (it follows the pointer exactly), with no swing, no lift easing (it lifts instantly) and no slide on release. Keyboard moves jump.

## 13. Performance budget

- Idle (all developed, nothing moving): zero frames, zero timers.
- Developing: JS under 0.3ms per frame for 10 photos (filter writes at 30 Hz); the browser's filter cost is one small image per developing photo.
- Dragging or sliding: one transform string per moving photo per frame, under 0.5ms total.
- No layout reads in frames (geometry is cached; the table rect is refreshed on pickup and scroll frames while held).
- 50 photos: works; the queue keeps at most ~12 developing at once (8s ÷ 0.7s).

## 14. Edge cases

- `photos` empty → an empty list in the root; no observers, no loop (state `developed`).
- One photo → centred on the table.
- Narrow container (320px) → the size clamp keeps photos at 8.5rem; they wrap one or two per row.
- Image fails → that photo `error`: the window shows the broken image with its alt over the latent colour, still movable.
- Photos added → new ones (new ids) appear latent and develop when seen; existing ones keep their position, film state and z-order. Photos removed → their state is dropped. Reordered → each keeps its own state; positions are re-derived from their new home slots plus their offsets.
- Resize → geometry refreshed; moved photos keep their offset from home and are clamped inside.
- A photo held when the component unmounts or `photos` changes → released without inertia.
- StrictMode → effect runs twice; the second run starts clean (inline styles cleared by the first cleanup).
- Two instances → separate ids, queues, loops.

## 15. Docs page (`apps/docs/app/develop/page.tsx`)

- Header "Develop"; lead: "Instant photos on a table. They develop one by one as you reach them. Pick one up and toss it; it slides and settles."
- Hero, full doc-column width:
  ```tsx
  <Develop
    className="mt-10 rounded-2xl bg-code"
    photos={[
      { src: "/samples/p1015.jpg", alt: "People on a flat cliff top above a long blue fjord", caption: "the fjord, early" },
      { src: "/samples/p1018.jpg", alt: "A wet single-track road winding under green cliffs in mist", caption: "road to the pass" },
      { src: "/samples/p1039.jpg", alt: "A tall waterfall falling into a mossy green gorge", caption: "falls, after rain" },
      { src: "/samples/p10.jpg", alt: "Treetops in front of a calm blue sea and far hills", caption: "above the trees" },
      { src: "/samples/p29.jpg", alt: "Snow on steep mountains under a clear blue sky", caption: "last light, snow" },
    ]}
  />
  ```
  plus `import "anwyn/develop.css"`.
- Blueprint caption: "Real instant-film proportions. Each photo develops through an SVG filter per channel: blue first, red last, mid-tones lifting as the gamma falls from 2.2 to 1."
- What it does: the table (flex-wrap, seeded strew); the development (chemistry in plain words); picking up, swinging and tossing.
- Usage: basic; with a handwriting font (`style={{ "--anwyn-develop-caption-font": "var(--font-hand)" } as CSSProperties}` and a note to load any handwriting font); `duration={0}` (already developed); `seed={7}`.
- Second live demo: the same five photos in a `max-w-sm` column with `seed={3}` to show wrapping on a narrow table.
- Props table (including the `DevelopPhoto` fields as a second small table), variables table, accessibility (keyboard table §8.4, screen-reader text §11, touch), reduced motion (§12), notes: "No CORS needed: development is an SVG filter on an ordinary image." and "Captions are text: they're selectable by screen readers but not by mouse, since the photo is a drag surface."
- Photo credits: end the page with `<PhotoCredits files={["p1015.jpg", "p1018.jpg", "p1039.jpg", "p10.jpg", "p29.jpg"]} />` (FOUNDATION §6.2, §6.3a), importing it from `../_site/doc`.

## 16. Tests

`film.node.test.ts`:
- `filmParams(0, 0.19, 0.25, 0.26, out)`: amplitudes 0, exponents 2.2, offsets 0.19 / 0.25 / 0.26 (±1e-6).
- `filmParams(1, …)`: amplitudes 1, exponents 1, offsets 0.
- At u = 0.3: k_B > k_G > k_R (blue leads), and k_R < 0.05.
- Every k is monotonic in u (sample 101 points).

`toss.node.test.ts`:
- Slide from v = (1500, 0) with wide bounds at h = 1/60: stops (returns false) between 0.55s and 0.62s; distance 383 ± 10px.
- v = (600, 0): distance 80 ± 6px.
- Wall: start at x = maxX − 1 with vx = 1000: after one step x = maxX and vx = −350 × (the friction factor of that step) within 1%.
- `swing(1, 0, 0, 1, 0) > 0` (grab right, moving down: clockwise); `swing(0, 0, 100, 0, 5) === 0` (inside the arm); result clamped to ±360.
- Simulated drag by a corner in a straight line to the right for 1s (60 frames, rotate by swing·dt, recompute the arm each frame): the grab point ends up ahead of the centre (its x offset > 0.9 × arm length).
- `boundsFor(100, 100, 400, 400, b)`: min = max = 50 (a photo bigger than the table stays centred).

`scatter.node.test.ts`: same inputs give identical output; 1000 keys: |jx| ≤ 8, |jy| ≤ 6, 1.2 ≤ |rot| ≤ 6.5; values have at most two decimals; changing the seed changes the output.

`develop.ssr.test.tsx`: five photos render five buttons with alts and captions, `data-anwyn-film="latent"`, jitter variables, filters with ids, `data-anwyn-theme="auto"`, state `latent`; `duration={0}` renders `data-anwyn-film="developed"`; two renders identical.

`develop.dom.test.tsx`:
- Root passthrough (`className`, `style`, rest, `ref`).
- Hydration: `renderToString(<Develop photos={five} seed={3} />)` into a container, then `hydrateRoot(container, <Develop photos={five} seed={3} />, { onRecoverableError })` inside `act`: `onRecoverableError` is never called, `console.error` is never called, and every `<li>`'s `style` attribute is the same string before and after hydration.
- `getAllByRole("button")` has five, each with `aria-pressed="false"` and the hint as description; a photo with `alt=""` and no caption is named "Photo 3 of 5".
- `intersect(button0, true, 0.6)` then `frames.run(2)`: button 0 `data-anwyn-film="developing"` and its img has `style.filter` `url(#…-f0)`; `intersect(button1, true, 0.6)`: button 1 still `latent` after 0.5s of frames, `developing` after 0.8s. After 8.2s of frames from its start, button 0 is `developed` and its img has no filter.
- Keyboard: focus button 2, `click` with `detail: 0` → `aria-pressed="true"`, live region "Picked up {caption}."; `ArrowRight`, then `frames.run(60)` → the first number in its `style.transform` (translate x) is the jitter in px plus 16 (±0.5; jsdom sizes are stubbed with `resize`, so give the root 600 × 400 and read the button's width the same way the code does); Escape, then `frames.run(60)` → the translate is back to the jitter in px and the rotation to the seeded tilt and live region "Put {caption} back."; Enter again then blur → put down.
- ArrowRight on a photo that isn't held: not prevented (`dispatchEvent` returns true).
- Reduced motion: state `still`, every photo `developed`, no frames pending.
- Unmount mid-development and mid-glide → `assertClean()`; StrictMode.

`test/browser/develop.browser.test.ts`:
- Mount default (five photos); screenshot at 0.3s and at 9.5s differ (>5% bytes); at 0.3s photo 0 is `developing` or `latent`; by 13s state `developed`; then `framesDuring(500)` = 0.
- Mouse drag photo 2 by 200px right in 10 moves and release with speed: its bounding box centre moved > 200px; it ends inside the root's box; frames = 0 one second later.
- A photo dragged far past the right edge stops inside (its centre ≤ root right − 0.3 × width).
- Scroll the stage offscreen during development: frames = 0 over 1s.
- Reduced motion: state `still`, all photos visible and developed, frames = 0.
- Dark: computed `--anwyn-develop-paper` is `#e9e6de`.
- No console errors throughout.

## 17. Acceptance checklist

- [ ] Looks like real instant prints: true proportions, warm white paper, soft paper shadow, captions sitting in the wide bottom strip.
- [ ] The table looks strewn, not gridded, and stays tidy at 360px, 768px and 1280px with 1, 5 and 20 photos.
- [ ] Development reads as chemistry: flat dark teal, then a cool ghost of the picture, then colour warming in, over ~8s; one after another, 0.7s apart, only once in view; pauses offscreen.
- [ ] No flash of the developed image before development (server HTML already latent) and no flash of latent under reduced motion or without JS.
- [ ] Pick up lifts and raises it; dragging by a corner swings it naturally; tossing slides and spins it to a stop; it never leaves the table.
- [ ] Touch: vertical swipes over photos scroll the page; sideways drag and long press pick up.
- [ ] Keyboard: full pick up / move / turn / put down / put back with announcements.
- [ ] Idle cost zero; no layout reads per frame; one transform write per moving photo.
- [ ] Reduced motion: developed still life; dragging works without inertia.
- [ ] Tests pass; no `any`; no colour literals in TSX (the latent fallback lives in `colours.ts`).
