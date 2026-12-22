# Dust

Entry `anwyn/dust` · component `Dust` · stylesheet `anwyn/dust.css` · class prefix `anwyn-dust` · variables `--anwyn-dust-*`.
Read `CONVENTIONS.md` and `FOUNDATION.md` §1 first. You own `packages/anwyn/src/dust/**`, `packages/anwyn/test/browser/dust.browser.test.ts` and `apps/docs/app/dust/**`. Touch nothing else.

## 1. Feel

A photograph that turns out to be made of fine square tiles, like a mosaic laid with care. Move a pointer across it and the tiles near it lift off and blow aside like dust from a shelf, tumbling a little, shrinking as they go, then drift back and settle into place one by one. Click, and the whole picture lets go: it bursts outward in a soft cloud, hangs for a breath, and gathers itself back together. It should feel physical and quiet: no glow, no colour shift, no sound of a "particle effect". At rest it is simply the picture, made of squares.

## 2. Public API

```ts
import type { ComponentPropsWithRef } from "react";

export interface DustProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onError"> {
  /** The picture. Any URL an <img> can load. Cross-origin images need CORS (see `crossOrigin`). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if it's purely decorative. */
  alt: string;
  /** Passed to the <img>: lets the browser pick a resolution. */
  srcSet?: string;
  /** Passed to the <img>, with `srcSet`. */
  sizes?: string;
  /** The picture's intrinsic width in px, as on <img>. With `height`, reserves its space before it loads. */
  width?: number;
  /** The picture's intrinsic height in px, as on <img>. */
  height?: number;
  /** Passed to the <img>. Needed for images on another origin, which must also send CORS headers. */
  crossOrigin?: "anonymous" | "use-credentials";
  /** Passed to the <img>. Default "lazy". */
  loading?: "lazy" | "eager";
  /** Size of each square, in CSS pixels, 3 to 24. Grows automatically if the picture would need more than 40,000 squares. Default 6. */
  cell?: number;
  /** Space between squares at rest, in CSS pixels, 0 to half of `cell`. Default 1. */
  gap?: number;
  /** Which part of the picture stays in view when it's cropped to fit, as [x, y] from 0 to 1 (like object-position). Default [0.5, 0.5]. */
  focus?: readonly [number, number];
  /** What a swipe on the picture does on touch screens. "scroll": vertical swipes scroll the page, sideways drags blow the dust. "blow": every drag blows the dust and the page doesn't scroll from it. Default "scroll". */
  touch?: "scroll" | "blow";
  /** Whether the picture gathers in from a loose cloud the first time it comes into view. Default true. */
  gatherOnEnter?: boolean;
  /** Accessible name of the scatter button. Default "Scatter the picture". */
  scatterLabel?: string;
  /** Called when the picture is scattered (by click, tap or keyboard). */
  onScatter?: () => void;
}

export function Dust(props: DustProps): React.ReactElement;
```

No `theme` prop: the only colour Dust draws itself is the focus ring, which follows `currentColor` (CONVENTIONS §4.6). Say so in the docs.

Clamping: `cell` to [3, 24]; `gap` to [0, cell / 2]; each `focus` value to [0, 1].

## 3. DOM

```html
<div class="anwyn-dust {className}" data-anwyn-state="loading" style="--anwyn-dust-focus: 50% 50%; {style}" {...rest} ref>
  <img class="anwyn-dust-img" src alt srcset sizes width height crossorigin loading decoding="async" draggable="false" />
  <canvas class="anwyn-dust-canvas" aria-hidden="true"></canvas>
  <button type="button" class="anwyn-dust-hit" aria-label="Scatter the picture"></button>
</div>
```

- `data-anwyn-state`: `loading` (image not decoded yet, or not yet seen), `ready` (canvas drawn and interactive), `still` (reduced motion: canvas drawn once, no interaction), `fallback` (no 2D context, or the image's pixels can't be read: the plain <img> shows), `error` (the image failed to load).
- The `<button>` is rendered only in `ready`. In every other state there is nothing to press.
- `--anwyn-dust-focus` is written inline from `focus` as `${x * 100}% ${y * 100}%`.
- The canvas extends beyond the picture by `--anwyn-dust-spill` on every side, so dust can fly past the edges; it never takes pointer events.

## 4. Stylesheet (`dust.css`, complete)

```css
/*
 * Anwyn · Dust. A picture made of small squares.
 * The <img> sets the size (and stays in the accessibility tree); the canvas draws the squares over it
 * and spills past its edges by --anwyn-dust-spill so blown dust stays visible.
 */
@import "../internal/theme.css";

:where(.anwyn-dust) {
  --anwyn-dust-spill: 64px;
  --anwyn-dust-ring: currentColor;
  --anwyn-dust-focus: 50% 50%;
}

.anwyn-dust {
  position: relative;
  display: block;
  touch-action: pan-y;
}

.anwyn-dust[data-anwyn-touch="blow"] {
  touch-action: none;
}

.anwyn-dust-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--anwyn-dust-focus);
  user-select: none;
}

/* The canvas takes over once it has drawn. The <img> stays for screen readers (opacity, not visibility). */
.anwyn-dust:is([data-anwyn-state="ready"], [data-anwyn-state="still"]) > .anwyn-dust-img {
  opacity: 0;
}

.anwyn-dust-canvas {
  position: absolute;
  inset: calc(-1 * var(--anwyn-dust-spill));
  width: calc(100% + 2 * var(--anwyn-dust-spill));
  height: calc(100% + 2 * var(--anwyn-dust-spill));
  pointer-events: none;
}

.anwyn-dust-hit {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.anwyn-dust-hit:focus-visible {
  outline: 2px solid var(--anwyn-dust-ring);
  outline-offset: 4px;
}

/* No JavaScript: the plain picture. */
@media (scripting: none) {
  .anwyn-dust-canvas {
    display: none;
  }
}
```

Variables table for docs:

| Variable | Light | Dark | What it sets |
|---|---|---|---|
| `--anwyn-dust-spill` | `64px` | same | How far past the picture's edges blown dust stays visible. Must be in px. |
| `--anwyn-dust-ring` | `currentColor` | same | Focus ring colour. |
| `--anwyn-dust-focus` | `50% 50%` | same | Set from the `focus` prop; don't set it directly. |

## 5. Files

```
src/dust/index.tsx         the component (effects, events, state attribute)
src/dust/field.ts          the particle field: allocation, physics step, scatter, gather, render into ImageData (pure; takes typed arrays and numbers; no DOM except ImageData passed in)
src/dust/dust.css
src/dust/field.node.test.ts
src/dust/dust.ssr.test.tsx
src/dust/dust.dom.test.tsx
```

`field.ts` must not import React or touch `document`/`window`. It may receive an `ImageData`-shaped object `{ data: Uint8ClampedArray; width: number; height: number }`.

## 6. Geometry

Inputs: picture box W × H (CSS px, the root's content box), `cell`, `gap`, spill M (CSS px, from `--anwyn-dust-spill` via `readCssNumber`), device ratio D (from `observeCanvasSize`, capped at 2 and at 4M device pixels for the whole canvas).

```ts
const MAX_SQUARES = 40_000;
let size = cell;
if ((W / size) * (H / size) > MAX_SQUARES) size = Math.ceil(Math.sqrt((W * H) / MAX_SQUARES) * 2) / 2;
const cols = Math.max(1, Math.floor(W / size));
const rows = Math.max(1, Math.floor(H / size));
const cellW = W / cols; // a hair over `size`, so the grid fills the box exactly
const cellH = H / rows;
const gapD = gap > 0 ? Math.max(1, Math.round(gap * D)) : 0;
```

Particle i = r × cols + c has home (CSS px, picture coordinates) `homeX = c * cellW`, `homeY = r * cellH`, centre `homeX + cellW / 2`. Its resting device rectangle on the canvas (canvas origin is (−M, −M) in picture coordinates):

```ts
const x0 = Math.round((M + c * cellW) * D);
const x1 = Math.round((M + (c + 1) * cellW) * D) - gapD;
const y0 = Math.round((M + r * cellH) * D);
const y1 = Math.round((M + (r + 1) * cellH) * D) - gapD;
// stored in restRect (Int32Array, 4 per particle): x0, y0, max(1, x1 - x0), max(1, y1 - y0)
```

Colours: `sampleGrid(img, coverCrop(img.naturalWidth, img.naturalHeight, W, H, fx, fy), cols, rows, 4)`. If it returns null → state `fallback`, `warnOnce("dust-cors", "Dust couldn't read the image's pixels. Serve it with CORS and pass crossOrigin=\"anonymous\", or host it on the same origin. Showing the plain image.")`. Pack each into a `Uint32Array` colour in the platform's byte order:

```ts
const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const pack = (r: number, g: number, b: number, a: number) =>
  littleEndian ? ((a << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;
```

Particles with sampled alpha < 16 are marked empty (never drawn).

Rebuild everything (arrays, colours, rest rects, full redraw) on: first ready, size change (W, H or D), `cell`, `gap`, `focus` or `src` change. A size change during motion drops the motion (all particles home) and redraws: acceptable.

## 7. The field (`field.ts`)

State, all typed arrays of length N (= cols × rows), allocated once per rebuild:

| Array | Type | Meaning |
|---|---|---|
| `ox, oy` | Float32 | offset from home, CSS px |
| `vx, vy` | Float32 | velocity, CSS px/s |
| `free` | Float32 | seconds left drifting with no spring (after a scatter) |
| `ramp` | Float32 | 0..1, how much of the spring is back (after a scatter) |
| `rnd` | Float32 | per-particle 0..1 (ragged edge of the push), from `Math.random()` at rebuild |
| `wx, wy` | Float32 | per-particle unit "wind" direction, random angle |
| `colour` | Uint32 | packed RGBA, 0 = empty |
| `restRect` | Int32 (×4) | resting device rectangle |
| `moving` | Uint8 | 1 while displaced or moving |

Constants (per-second units; tuned from the lab sketch's per-frame values: spring 0.014/frame², damping 0.9/frame, push 2.2 px/frame, pointer carry 0.25):

```ts
export const SPRING = 50;          // 1/s², pull home
export const DAMPING = 6.3;        // 1/s, air
export const FREE_DAMPING = 2.2;   // 1/s, while drifting after a scatter
export const PUSH = 132;           // px/s added per step at the pointer's centre
export const CARRY = 0.25;         // share of the pointer's velocity passed on
export const WIND = 46;            // px/s of per-particle sideways tumble at full push
export const SETTLE_POS = 0.25;    // px: |ox| + |oy| below this...
export const SETTLE_VEL = 6;       // px/s: ...and |vx| + |vy| below this snaps home
export const RAMP_TIME = 0.6;      // s for the spring to come back after drifting
```

Push radius: `R = clamp(0.11 * Math.min(W, H), 36, 96)`. Scale for scatter distances: `S = clamp(Math.min(W, H) / 440, 0.5, 1.6)`.

Step (fixed h = 1/60 s via `createFixedStep`; called with a stable function):

```ts
/** Advances every particle one step. Returns true if anything is still moving. */
export function stepField(f: Field, h: number, p: PointerState): boolean {
  const { n, ox, oy, vx, vy, free, ramp, rnd, wx, wy, moving, centreX, centreY } = f;
  const R = f.radius, R2 = R * R;
  let any = false;
  for (let i = 0; i < n; i++) {
    let x = ox[i], y = oy[i], u = vx[i], v = vy[i];
    if (p.active) {
      const dx = centreX[i] + x - p.x;
      const dy = centreY[i] + y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        const dist = Math.sqrt(d2);
        const d = dist * (0.6 + 0.8 * rnd[i]); // ragged edge, not a circle
        if (d < R) {
          const k = (1 - d / R) ** 1.5;
          const inv = 1 / (dist || 1);
          u += (dx * inv * PUSH + p.vx * CARRY + wx[i] * WIND) * k;
          v += (dy * inv * PUSH + p.vy * CARRY + wy[i] * WIND) * k;
        }
      }
    }
    if (x !== 0 || y !== 0 || u !== 0 || v !== 0) {
      let spring = SPRING, air = DAMPING;
      if (free[i] > 0) {
        free[i] -= h;
        spring = 0;
        air = FREE_DAMPING;
      } else if (ramp[i] < 1) {
        ramp[i] = Math.min(1, ramp[i] + h / RAMP_TIME);
        const t = ramp[i];
        spring = SPRING * t * t * (3 - 2 * t);
        air = FREE_DAMPING + (DAMPING - FREE_DAMPING) * t;
      }
      u += (-spring * x - air * u) * h;
      v += (-spring * y - air * v) * h;
      x += u * h;
      y += v * h;
      if (free[i] <= 0 && Math.abs(x) + Math.abs(y) < SETTLE_POS && Math.abs(u) + Math.abs(v) < SETTLE_VEL) {
        x = y = u = v = 0;
        moving[i] = 0;
      } else {
        moving[i] = 1;
        any = true;
      }
    }
    ox[i] = x; oy[i] = y; vx[i] = u; vy[i] = v;
  }
  return any;
}
```

(`centreX/centreY` are Float32Arrays of home centres in picture CSS px, precomputed at rebuild.)

Pointer state (`PointerState`, one object per instance, mutated, never reallocated): `active`, `x`, `y` (picture CSS px), `vx`, `vy` (CSS px/s). On each `pointermove`: measure the root rect (allowed: handler, not frame), compute picture coordinates, raw velocity = Δposition / Δtime (`event.timeStamp`), then `p.vx = p.vx * 0.5 + raw * 0.5` (same for y), clamp each to ±3000. Every physics step also decays it: `p.vx *= Math.exp(-10 * h)`. `pointerleave` / `pointercancel` / window `blur` set `active = false`.

Scatter (from point P in picture CSS px; P = centre for keyboard):

```ts
export function scatter(f: Field, px: number, py: number, scale: number, random: () => number): void {
  for (let i = 0; i < f.n; i++) {
    let dx = f.centreX[i] + f.ox[i] - px;
    let dy = f.centreY[i] + f.oy[i] - py;
    const len = Math.hypot(dx, dy) || 1;
    const turn = (random() - 0.5) * 1.2; // radians of jitter
    const c = Math.cos(turn), s = Math.sin(turn);
    const ux = (dx / len) * c - (dy / len) * s;
    const uy = (dx / len) * s + (dy / len) * c;
    const r = random();
    const speed = (380 + 900 * r * r) * scale;
    f.vx[i] = ux * speed;
    f.vy[i] = uy * speed - 140 * scale; // a little lift, like blown dust
    f.free[i] = 0.18 + 0.75 * random();
    f.ramp[i] = 0;
    f.moving[i] = 1;
  }
}
```

Gather in (first time in view, if `gatherOnEnter`): for each particle, angle a = random × 2π, distance `(40 + 160 * random()) * S`; `ox = cos(a) * d`, `oy = sin(a) * d`, `vx = vy = 0`, `free = 0.5 * random()`, `ramp = 0`, `moving = 1`. Then wake the loop.

## 8. Rendering (fast path: ImageData with a dirty rectangle)

One `ImageData` the size of the canvas (device px), with a `Uint32Array` view of its buffer, allocated at rebuild. Never `fillRect`, never `fillStyle` per square.

- **Full draw** (after rebuild, and for the reduced-motion still): clear the whole buffer (`u32.fill(0)`), draw every non-empty particle at its current rectangle, `putImageData(image, 0, 0)`.
- **Frame draw** (while moving): the dirty region is the union of last frame's dirty region and this frame's rectangles of all particles with `moving[i] === 1` (and those that just settled this frame, which `stepField` marks by leaving `moving[i]` at 1 for the frame they snap; clear it after drawing). Clear that region in the buffer, redraw the **resting** particles whose home cells intersect it (iterate only the column/row range it covers), then draw the moving particles on top, then `putImageData(image, 0, 0, rx, ry, rw, rh)`.

```ts
/** Fills a device-pixel rectangle, clipped to the region [rx0, rx1) × [ry0, ry1). */
function fillRect(u32: Uint32Array, stride: number, x: number, y: number, w: number, h: number, colour: number,
                  rx0: number, ry0: number, rx1: number, ry1: number): void {
  const xa = x > rx0 ? x : rx0, xb = x + w < rx1 ? x + w : rx1;
  const ya = y > ry0 ? y : ry0, yb = y + h < ry1 ? y + h : ry1;
  if (xa >= xb || ya >= yb) return;
  for (let row = ya; row < yb; row++) u32.fill(colour, row * stride + xa, row * stride + xb);
}

/** A moving particle shrinks as it flies: full size at home, 50% when 90px or more away. */
function movingRect(i: number, f: Field, D: number, out: Int32Array): void {
  const rx = f.restRect[i * 4], ry = f.restRect[i * 4 + 1], rw = f.restRect[i * 4 + 2], rh = f.restRect[i * 4 + 3];
  const away = Math.min(1, Math.hypot(f.ox[i], f.oy[i]) / 90);
  const s = 1 - 0.5 * away;
  const w = Math.max(1, Math.round(rw * s)), h = Math.max(1, Math.round(rh * s));
  const cx = rx + rw / 2 + f.ox[i] * D, cy = ry + rh / 2 + f.oy[i] * D;
  out[0] = Math.round(cx - w / 2); out[1] = Math.round(cy - h / 2); out[2] = w; out[3] = h;
}
```

`out` is a preallocated `Int32Array(4)` per field. Track the dirty union in four integers (no objects). Clamp regions to the canvas. If the dirty region covers more than 60% of the canvas, do a full draw instead (cheaper than many partial rows).

## 9. Lifecycle (`index.tsx`)

One main effect, dependencies `[src, cell, gap, focusX, focusY, gatherOnEnter, still]` (`still = useReducedMotion()`; split `focus` into two numbers so the array identity doesn't re-run it). Inside:

1. Get `canvas.getContext("2d")`. Null → state `fallback`, return (cleanup only).
2. `const abort = new AbortController()`. `await whenImageReady(img, abort.signal)` (wrap in an async IIFE; ignore rejections caused by abort). Failure → state `error`.
3. Start `observeCanvasSize(canvas, onSize)`. `onSize` computes W = cssWidth − 2M, H = cssHeight − 2M; if W < 1 or H < 1, stop the loop and keep the state as it is; otherwise rebuild (§6) and:
   - `still`: full draw at rest; state `still`. No loop, no listeners.
   - else: full draw; state `ready`; if this is the first time and the root has never been in view, wait for it (below).
4. `observeInView(root, ..., { threshold: 0.1 })` (0.35 in the first draft: at that point the resting picture visibly popped into a cloud): the first time it's in view and `gatherOnEnter && !still`, call gather and wake. (Before that first time, draw at rest so a fast scroller still sees a picture.)
5. `createLoop({ target: root, step })` where `step(dt)` runs `fixed.advance(dt, stepOnce)` then draws; returns `anyMoving || pointer.active`.
6. Listeners on the root (not window): `pointermove`, `pointerleave`, `pointercancel`; window `blur` only while the pointer is active (add on first move, remove on leave). Each move wakes the loop.
7. The button's `onClick` (React prop): `event.detail === 0` (keyboard) → scatter from the centre; else from the click point. Then call `onScatter`. Wake the loop.
8. Cleanup: abort, dispose loop, stop observers, remove listeners, release the ImageData (set the variable to null).

Hold all mutable simulation state in variables inside the effect (or one object in a ref created there), never React state. React state holds only `state` (the lifecycle word) and is set only when it changes.

`touch` renders `data-anwyn-touch={touch}` on the root; the stylesheet maps it to `touch-action`.

## 10. Interaction summary

| Input | Result |
|---|---|
| Mouse moves over the picture | Squares within R blow aside and drift home. |
| Touch drag (default) | Sideways drags blow dust; a vertical swipe scrolls the page (the browser takes it; `pointercancel` ends the gust). |
| Touch drag with `touch="blow"` | Every drag blows dust; the page doesn't scroll from a drag that starts on the picture. |
| Click or tap | Scatter from that point; gather back. |
| Tab | Focuses the scatter button; ring around the picture. |
| Enter or Space | Scatter from the centre. |
| Second scatter while gathering | Applies again from the current positions (no queueing). |

## 11. Screen readers

- The `<img>` is read with its `alt` (it stays in the tree; only its opacity changes).
- The button reads "Scatter the picture, button" (or `scatterLabel`). Nothing is announced on scatter (the picture's meaning doesn't change).
- The canvas is hidden.

## 12. Reduced motion (designed still state)

The picture drawn once as the resting mosaic: every square in place with its hairline gap, so the piece still reads as "a picture made of squares". No gather-in, no pointer response, no button, `data-anwyn-state="still"`. Switching reduced motion on while dust is flying lands everything home in the next frame (the effect re-runs with `still = true` and does a full draw at rest).

## 13. Performance budget

- At 480 × 600 with `cell` 6 (8,000 squares): physics under 0.4ms per step; a pointer gust's frame (dirty region ~200 × 200 device px) under 1.5ms total.
- Scatter (full-canvas redraws) under 6ms per frame at 480 × 600, DPR 2.
- Idle: zero frames (loop asleep), zero timers.
- No allocations per frame: every array is allocated at rebuild; the dirty union lives in numbers; `movingRect` writes into a preallocated `Int32Array(4)`.

## 14. Edge cases

- Image fails → `error`: the `<img>` shows its broken state with alt (browser default), no canvas work.
- Cross-origin without CORS → `fallback` (§6), plain picture, no button.
- Root with no size (hidden tab panel) → nothing allocated; resumes on resize.
- Transparent PNG → transparent areas have no squares; they never get drawn.
- Very large picture (2000 × 2000) → cell grows to keep ≤ 40,000 squares; canvas DPR lowered to keep ≤ 4M pixels.
- `src` changes → full restart (new sampling, gather-in again if in view).
- StrictMode → the effect runs, cleans up, runs again; the second run must reach `ready` the same way (the image is already decoded, so it's immediate).
- Several on a page → each its own field and loop; offscreen ones cost nothing.

## 15. Docs page (`apps/docs/app/dust/page.tsx`)

Replace the stub completely, following CONVENTIONS §16.

- Header: name "Dust"; lead: "A picture made of small squares. Move your pointer across it and they blow aside like dust, then drift back. Click it to scatter the whole picture."
- Hero: `<Dust src="/samples/p1043.jpg" width={900} height={1100} alt="Granite cliffs above a still river lined with pines" className="mx-auto mt-10 w-full max-w-[22rem]" />` plus `import "anwyn/dust.css"` at the top of the page.
- Blueprint: `<Blueprint slug="dust">Each square takes the average colour of its cell. Inside the pointer's radius it's pushed away; a spring pulls it home and the air slows it.</Blueprint>`
- What it does: three short paragraphs (the grid and averaging; the push, spring and air; the scatter and the gather).
- Usage snippets:
  1. Basic (as the hero, with `width`/`height`).
  2. Cropped to a shape: `<Dust src={...} alt={...} focus={[0.5, 0.3]} className="aspect-[16/9] w-full" />` and a second live demo showing it with `/samples/p15.jpg`, alt "A thin waterfall in a mossy gorge, slate stones in front".
  3. Coarser squares: `cell={10} gap={2}`.
- Props table: every prop in §2 with type, default and description (copy the JSDoc).
- Styling: the variables table in §4; note "Size it like an image: it fills the width it's given at the picture's own aspect ratio, or set a height or aspect ratio and it crops to fit (cover)." and "No theme prop: the picture brings its own colours; the focus ring follows your text colour."
- Accessibility: the img and button as in §11; keyboard table from §10.
- Reduced motion: §12 in one paragraph.
- Notes: "Images from another origin need CORS…" (the warnOnce text, expanded); "The squares are drawn with ImageData into a canvas the size of the picture plus its spill; only the area that moved is repainted."
- Photo credits: end the page with `<PhotoCredits files={["p1043.jpg", "p15.jpg"]} />` (FOUNDATION §6.2, §6.3a), importing it from `../_site/doc`.

## 16. Tests

`field.node.test.ts`:
- Rebuild math: 480 × 600, cell 6 → 80 × 100 = 8000; 3000 × 3000, cell 6 → cell grows, cols × rows ≤ 40,000.
- A single displaced particle (ox = 30) with no pointer returns to exactly 0 within 120 steps and `stepField` returns false afterwards.
- Pointer at a particle's centre pushes it away from the pointer (sign of ox matches dx) and the push is zero outside R / 0.6.
- `scatter` then 300 steps: every particle home (ox = oy = 0), all `moving` 0.
- `fillRect` clips correctly at region edges (write into a 10 × 10 buffer and check counts).

`dust.ssr.test.tsx`: renders the img with alt and `data-anwyn-state="loading"`, no button, same HTML twice, `--anwyn-dust-focus: 50% 50%`.

`dust.dom.test.tsx` (canvas context is null in jsdom):
- `className`, `style`, rest, `ref` reach the root; the img has the given alt, width, height, `loading="lazy"`.
- With no 2D context the state becomes `fallback`, no button, no frames pending, `assertClean()` after unmount.
- `touch="blow"` sets `data-anwyn-touch="blow"`.
- `focus={[0, 1]}` writes `--anwyn-dust-focus: 0% 100%`.
- StrictMode render + unmount → `assertClean()`.

`test/browser/dust.browser.test.ts`:
- Mount default; wait 2.5s; state `ready`; screenshot of `#stage .anwyn-dust` > 20,000 bytes; `framesDuring(500)` = 0 (asleep after gathering).
- Move the mouse across the picture in 10 steps; frames > 0 during; then 2s later frames = 0 again.
- Click the centre: frames > 0; after 3s frames = 0; no errors.
- Keyboard: focus the button (Tab from the body), press Enter: frames > 0.
- Reduced motion: state `still`, no button, frames = 0 over 1s, screenshot > 20,000 bytes.
- Cross-origin without CORS: start a second server (FOUNDATION §4.5) and mount with `src` = its `/fixture.svg`, no `crossOrigin`: state `fallback`, the img visible (opacity 1), no button, exactly one console warning starting `[anwyn]` and no errors.
- Unmount: frames = 0 over 500ms.

## 17. Acceptance checklist

- [ ] At rest it is the picture as a fine mosaic with hairline gaps, sharp at DPR 1 and 2 (no blur, no seams, gaps even).
- [ ] Squares blow aside with a ragged edge (not a perfect circle), tumble slightly sideways, shrink as they fly and settle within about a second.
- [ ] Click scatters into a soft cloud that hangs briefly and gathers back over 1.5–2s, squares arriving at different moments.
- [ ] First appearance gathers in from a loose cloud (when `gatherOnEnter`), once.
- [ ] Dust flies visibly past the picture's edges within the spill.
- [ ] Any aspect ratio, any container width, cropped correctly with `focus` (the canvas lines up exactly with what the <img> would show).
- [ ] Sleeps when still; nothing runs offscreen or in a hidden tab; idle frames = 0.
- [ ] Reduced motion shows the still mosaic and nothing else.
- [ ] Keyboard scatter works; focus ring visible in both schemes.
- [ ] CORS failure and load failure show the plain picture / alt, no console errors other than the one dev warning.
- [ ] All tests pass; no colour literals in TSX; no `any`.
