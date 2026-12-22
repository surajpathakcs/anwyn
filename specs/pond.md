# Pond

Entry `anwyn/pond` · component `Pond` · stylesheet `anwyn/pond.css` · class prefix `anwyn-pond` · variables `--anwyn-pond-*`.
Read `CONVENTIONS.md` and `FOUNDATION.md` §1 first. You own `packages/anwyn/src/pond/**`, `packages/anwyn/test/browser/pond.browser.test.ts` and `apps/docs/app/pond/**`. Touch nothing else.

## 1. Feel

Looking down into clear, shallow water over a photograph, the way you look at stones in a stream. The surface is still. A pointer drawn across it leaves a soft wake of ripples that bend the picture underneath and catch the light on their crests; a click drops a small stone, sending a clean ring outward that fades before it reaches the edge. Every few seconds something tiny lands on its own: a seed, a drop from a leaf. Nothing splashes, nothing is blue for the sake of it: the water is only slightly tinted, and the picture stays the star. The edges are open water (no rings bouncing off the frame), as if the photo is a window onto a larger pond.

## 2. Public API

```ts
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

interface PondBaseProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onError"> {
  /** Whether small drops land on the water by themselves now and then. Default true. */
  ambient?: boolean;
  /** What a swipe on the water does on touch screens. "scroll": vertical swipes scroll the page, sideways drags and taps make ripples. "ripple": every drag makes ripples and the page doesn't scroll from it. Default "scroll". */
  touch?: "scroll" | "ripple";
  /** How strongly the ripples bend what's underneath, 0 to 2. 1 bends up to 18 CSS px. Default 1. */
  strength?: number;
  /** Which palette the water's tint and light use. "auto" follows the visitor's system setting. Default "auto". */
  theme?: Theme;
  /** Accessible name of the keyboard button that drops a stone. Default "Drop a stone". */
  stoneLabel?: string;
}

export interface PondImageProps extends PondBaseProps {
  /** The picture under the water. Cross-origin images need CORS (see `crossOrigin`). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if it's purely decorative. */
  alt: string;
  srcSet?: string;
  sizes?: string;
  /** Intrinsic width in px, as on <img>. With `height`, reserves the space before it loads. */
  width?: number;
  height?: number;
  crossOrigin?: "anonymous" | "use-credentials";
  /** Default "lazy". */
  loading?: "lazy" | "eager";
  /** Which part stays in view when cropped to fit, [x, y] from 0 to 1. Default [0.5, 0.5]. */
  focus?: readonly [number, number];
  children?: never;
}

export interface PondContentProps extends PondBaseProps {
  /**
   * Anything, under the water. The water can't bend live content, so over children it shows only the
   * surface: light catching the ripples and their soft shading. Your content stays sharp and usable.
   */
  children: ReactNode;
  src?: never;
  alt?: never;
}

/** A picture (or any content) under still water. */
export type PondProps = PondImageProps | PondContentProps;
export function Pond(props: PondProps): React.ReactElement;
```

`strength` clamps to [0, 2]. Focus values clamp to [0, 1].

## 3. DOM

Image mode:

```html
<div class="anwyn-pond" data-anwyn-theme="auto" data-anwyn-state="loading" data-anwyn-touch="scroll" style="--anwyn-pond-focus: 50% 50%">
  <img class="anwyn-pond-img" src alt ... decoding="async" draggable="false" />
  <canvas class="anwyn-pond-canvas" aria-hidden="true"></canvas>
  <button type="button" class="anwyn-pond-hit" style="{srOnly}">Drop a stone</button>
</div>
```

Content mode: the `<img>` is replaced by `<div class="anwyn-pond-content">{children}</div>`; canvas and button as above.

- The canvas never takes pointer events. The root listens for pointer events, so content stays clickable in content mode.
- The button is visually hidden (`srOnly`) and exists for keyboard users; when it has keyboard focus the root shows the ring (CSS `:has`).
- States: `loading`, `ready`, `still` (reduced motion), `fallback` (no WebGL, shader failure, or unreadable cross-origin image), `error` (image failed to load).

## 4. Stylesheet (`pond.css`, complete)

```css
/*
 * Anwyn · Pond. A picture (or content) under still water.
 * The canvas draws the water over the <img> with WebGL; over children it draws only the light.
 */
@import "../internal/theme.css";

:where(.anwyn-pond) {
  --anwyn-pond-tint: rgb(52 84 78);
  --anwyn-pond-tint-amount: 0.06;
  --anwyn-pond-glint: #fffaf0;
  --anwyn-pond-glint-amount: 0.5;
  --anwyn-pond-shade: #0d1a1a;
  --anwyn-pond-shade-amount: 0.35;
  --anwyn-pond-radius: 0px;
  --anwyn-pond-ring: currentColor;
  --anwyn-pond-focus: 50% 50%;
  @variant anwyn-dark {
    --anwyn-pond-tint: rgb(14 30 32);
    --anwyn-pond-tint-amount: 0.1;
    --anwyn-pond-glint: #dfeae6;
    --anwyn-pond-glint-amount: 0.35;
    --anwyn-pond-shade: #000a0c;
    --anwyn-pond-shade-amount: 0.45;
  }
}

.anwyn-pond {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--anwyn-pond-radius);
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
}

.anwyn-pond[data-anwyn-touch="ripple"] {
  touch-action: none;
}

.anwyn-pond-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--anwyn-pond-focus);
  user-select: none;
}

.anwyn-pond:is([data-anwyn-state="ready"], [data-anwyn-state="still"]) > .anwyn-pond-img {
  opacity: 0;
}

.anwyn-pond-content {
  position: relative;
}

.anwyn-pond-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.anwyn-pond:has(> .anwyn-pond-hit:focus-visible) {
  outline: 2px solid var(--anwyn-pond-ring);
  outline-offset: 4px;
}

@media (scripting: none) {
  .anwyn-pond-canvas {
    display: none;
  }
}
```

Variables (docs table): tint, tint-amount, glint, glint-amount, shade, shade-amount, radius, ring, with the values above. Amount variables are unitless 0..1 numbers. Colours and amounts are read when the piece starts and when the resolved scheme changes.

## 5. Files

```
src/pond/index.tsx        component, lifecycle, events
src/pond/water.ts         the height field: sizing, drops, step, slope encoding (pure)
src/pond/gl.ts            WebGL: compile, buffers, textures, uniforms, draw, dispose (DOM types only)
src/pond/pond.css
src/pond/water.node.test.ts
src/pond/pond.ssr.test.tsx
src/pond/pond.dom.test.tsx
```

## 6. The water (`water.ts`)

Grid: one cell per `cell` CSS px.

```ts
export function cellSize(W: number, H: number): number {
  return Math.max(3, Math.ceil(Math.sqrt((W * H) / 30000)));
}
// gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2  (one border cell each side, always 0)
```

State: `cur`, `prev` (Float32Array gw × gh), `damp` (Float32Array gw × gh, precomputed), `slopes` (Uint8Array gw × gh × 2, the upload buffer).

Damping with an absorbing edge (no reflections from the frame):

```ts
export const DAMPING = 0.978;
export const SPONGE = 12; // cells
export const SPONGE_DAMPING = 0.35;
// for each cell: e = distance in cells to the nearest border cell (0 at the border)
damp[i] = e >= SPONGE ? DAMPING : DAMPING - SPONGE_DAMPING * (1 - e / SPONGE) ** 2;
```

Drop (a smooth cosine dimple, pushed down):

```ts
/** cx, cy, radius in cells. */
export function drop(w: Water, cx: number, cy: number, radius: number, depth: number): void {
  const r = Math.max(1.5, radius), span = Math.ceil(r);
  const x0 = Math.round(cx), y0 = Math.round(cy);
  for (let j = -span; j <= span; j++) {
    for (let i = -span; i <= span; i++) {
      const d = Math.sqrt(i * i + j * j);
      if (d > r) continue;
      const x = x0 + i, y = y0 + j;
      if (x < 1 || y < 1 || x >= w.gw - 1 || y >= w.gh - 1) continue;
      w.cur[y * w.gw + x] -= depth * (Math.cos((d / r) * Math.PI) + 1) * 0.5;
    }
  }
  w.calm = false;
}
```

Drop sizes (CSS px → cells by dividing by `cell`):

| Source | Radius | Depth |
|---|---|---|
| Stone (click, tap, keyboard) | 16px | 380 |
| Pointer trail, per drop | 6px | `min(60, 12 + 3 * v)` where v = pointer speed in CSS px per 1/60 s |
| Ambient | 4px | 90 |

Step (fixed 60 Hz; the classic two-buffer wave equation):

```ts
/** One step. Returns the largest |height| left, so the caller can tell when the water is calm. */
export function stepWater(w: Water): number {
  const { gw, gh, cur, prev, damp } = w;
  let peak = 0;
  for (let y = 1; y < gh - 1; y++) {
    for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x;
      const v = ((cur[i - 1] + cur[i + 1] + cur[i - gw] + cur[i + gw]) * 0.5 - prev[i]) * damp[i];
      prev[i] = v;
      const a = v < 0 ? -v : v;
      if (a > peak) peak = a;
    }
  }
  w.cur = prev;
  w.prev = cur;
  return peak;
}

export const CALM = 1.5;
// The caller treats the water as calm when stepWater returns < CALM twice in a row: it then fills both
// buffers with 0, encodes once (all 128), draws once, and lets the loop sleep.
```

Slope encoding (what the shader reads; 2 bytes per cell, LUMINANCE_ALPHA):

```ts
export const SLOPE_SCALE = 40; // height difference over two cells that maps to full refraction
export function encodeSlopes(w: Water): void {
  const { gw, gh, cur, slopes } = w;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      const gx = x > 0 && x < gw - 1 ? cur[i + 1] - cur[i - 1] : 0;
      const gy = y > 0 && y < gh - 1 ? cur[i + gw] - cur[i - gw] : 0;
      const sx = gx / SLOPE_SCALE, sy = gy / SLOPE_SCALE;
      slopes[i * 2] = 128 + 127 * (sx < -1 ? -1 : sx > 1 ? 1 : sx);
      slopes[i * 2 + 1] = 128 + 127 * (sy < -1 ? -1 : sy > 1 ? 1 : sy);
    }
  }
}
```

(Writing a float into a `Uint8Array` truncates; `128 + 127 * s` is within 1..255. Fine.)

## 7. Drawing (`gl.ts`, WebGL 1)

Context: `canvas.getContext("webgl", { alpha: contentMode, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: "low-power" })`. Null → `fallback`.

One full-screen triangle (`[-1, -1, 3, -1, -1, 3]` in a static buffer). Two textures:
- `uImage` (image mode only): RGBA, from `drawCrop(img, coverCrop(natW, natH, W, H, fx, fy), tw, th)` where `tw × th` = W × H × D, scaled down proportionally so neither side exceeds 2048. `LINEAR`, `CLAMP_TO_EDGE`, no mipmaps. If `texImage2D` throws (`SecurityError`: tainted cross-origin image) → `fallback` with the same CORS warning text as Dust (key `"pond-cors"`).
- `uSurface`: `LUMINANCE_ALPHA`, `UNSIGNED_BYTE`, gw × gh, `LINEAR`, `CLAMP_TO_EDGE`; `gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)`. Allocated with `texImage2D` on rebuild, updated with `texSubImage2D` each drawn frame.

Vertex shader:

```glsl
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); // (0,0) top-left, like the uploaded rows
  gl_Position = vec4(aPos, 0.0, 1.0);
}
```

Fragment shader:

```glsl
precision mediump float;
uniform sampler2D uImage;
uniform sampler2D uSurface;
uniform vec2 uRefract;      // largest offset, in uv units, per axis
uniform float uHasImage;    // 1 image mode, 0 content mode
uniform vec3 uTint;
uniform float uTintAmount;
uniform vec3 uGlint;
uniform float uGlintAmount;
uniform vec3 uShade;
uniform float uShadeAmount;
varying vec2 vUv;

// Toward the light: up and to the left on screen, in front. Normalised.
const vec3 L = vec3(-0.37, -0.49, 0.79);

void main() {
  vec4 s = texture2D(uSurface, vUv);
  vec2 slope = (vec2(s.r, s.a) - 0.5) * 2.0;
  vec3 n = normalize(vec3(-slope * 0.9, 1.0));
  vec3 h = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = max(pow(max(dot(n, h), 0.0), 90.0) - pow(h.z, 90.0), 0.0);
  float glint = clamp(spec * 6.0, 0.0, 1.0) * uGlintAmount;
  float shade = clamp((L.z - dot(n, L)) * 3.0, 0.0, 1.0) * uShadeAmount;
  if (uHasImage > 0.5) {
    vec2 uv = clamp(vUv + slope * uRefract, 0.0, 1.0);
    vec3 c = texture2D(uImage, uv).rgb;
    c = mix(c, uTint, uTintAmount);
    c = mix(c, uShade, shade);
    c += uGlint * glint;
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  } else {
    float a = glint + shade * (1.0 - glint);
    gl_FragColor = vec4(uGlint * glint + uShade * shade * (1.0 - glint), a); // premultiplied
  }
}
```

Uniforms: `uRefract = (strength * 18 / W, strength * 18 / H)`; colours from `readCssColours(root, ["--anwyn-pond-tint", "--anwyn-pond-glint", "--anwyn-pond-shade"])` divided by 255; amounts from `readCssNumber(root, "--anwyn-pond-<x>-amount", default)`. Re-read on mount and when `useColorScheme(theme)` changes; then redraw once.

Compile or link failure → `fallback`, `warnOnce("pond-gl", "Pond couldn't start WebGL; showing the still picture.")`.

Context loss: listen for `webglcontextlost` (call `preventDefault()`, dispose the loop's work, state stays `ready` but nothing draws) and `webglcontextrestored` (recreate program, buffer, textures, re-upload, wake). Dispose on unmount: delete textures, buffer, program, shaders. Do not call `loseContext()` (see §13, StrictMode).

## 8. Lifecycle (`index.tsx`)

Main effect, dependencies `[src, contentMode, still, focusX, focusY]`; a separate small effect re-reads colours on `[scheme]` and updates `strength` from a `useLatest` ref (no restart).

1. Image mode: `whenImageReady(img, signal)`; failure → `error`.
2. Create GL (§7). `observeCanvasSize(canvas, onSize)` (DPR cap 2, 4M pixels). `onSize`: if W or H < 1, sleep. Else: `gl.viewport`, rebuild water if the grid size changed (heights reset to 0), and rebuild the image texture debounced by 150ms (keep drawing with the old texture meanwhile; the first build is immediate).
3. `still`: simulate one stone at (0.62 W, 0.42 H) and run `stepWater` 70 times, encode, draw once, state `still`. No loop, no listeners, no timers.
4. Otherwise state `ready`; `createLoop({ target: root, step })`. `step(dt)`: `fixed.advance(dt, stepOnce)`; if any step ran, `encodeSlopes`, upload, draw; return `!calm`.
5. Ambient: while visible, not hidden, `ambient` true and not `still`, a `setTimeout` schedules the next drop `1600 + 2600 * Math.random()` ms ahead at a random point in the middle 85% of the box. On fire: drop, wake, schedule the next. Clear it when the root leaves view (`observeInView`, rootMargin "100px") or the tab hides; re-arm on return. Read `ambient` through `useLatest` so toggling it doesn't restart anything.
6. Pointer (listeners on the root): `pointermove` → trail drops along the segment from the last position, one every 6 CSS px (at most 24 per event), depth from speed (speed = distance / (Δt × 60)); `pointerleave`/`pointercancel` → forget the last position. `pointerdown` (primary button or touch) remembers the point; `pointerup` within 8px and 400ms of it → stone at that point. In content mode, ignore the stone if `event.target.closest("a, button, input, select, textarea, label, [contenteditable]")` is inside the content (let links work); trails still happen.
7. Button `onClick` → stone at the centre.
8. Cleanup: abort, dispose loop, clear ambient timer, stop observers, remove listeners, dispose GL.

All simulation state in effect-scope variables. React state only for the lifecycle word.

## 9. Interaction summary

| Input | Result |
|---|---|
| Pointer moves over the water | A wake of small ripples along the path, stronger the faster it moves. |
| Click / tap | A stone: one clean ring spreading and fading over ~2.5s. |
| Touch vertical swipe (default) | Scrolls the page; a short trail may form before the browser takes it. |
| `touch="ripple"` | Every drag makes ripples; the page doesn't scroll from drags that start on it. |
| Tab | Focuses the hidden "Drop a stone" button; the ring appears around the whole pond. |
| Enter / Space | A stone at the centre. |
| Nothing | Every 1.6–4.2s a tiny drop lands somewhere (if `ambient`). |

## 10. Screen readers

Image mode: the `<img>` alt, then "Drop a stone, button". Content mode: the content as written, then the button. The canvas is hidden. Nothing is announced on drops.

## 11. Reduced motion (designed still state)

The picture under water with a single frozen ring: one stone's ripples caught a little over a second after it landed, slightly off-centre (62%, 42%), so the stillness reads as water rather than a plain photo. No ambient drops, no response to the pointer, the keyboard button is not rendered. In content mode the same frozen ring of light lies over the content.

## 12. Performance budget

- CPU per step at 30,000 cells: under 1ms (`stepWater` + `encodeSlopes`). Upload of gw × gh × 2 bytes per drawn frame (60 KB at 30k cells).
- GPU: one textured triangle, trivially cheap at DPR 2.
- Idle with `ambient={false}`: zero frames and timers once calm (about 4 to 5 s after the last ripple; retuned in review from 0.985 / 0.5, which took about 11 s).
- With `ambient` on: the loop runs only while ripples are alive (each drop's ring lasts ~2.5s; between drops it sleeps), and never offscreen or hidden.
- No per-frame allocations; `stepOnce` is a stable function.

## 13. Edge cases

- No WebGL / shader failure / tainted image → `fallback`: the plain picture (or plain content), no button.
- Image fails → `error`, alt shown by the browser.
- Resize: grid rebuilt when its size changes (ripples reset), texture rebuilt after 150ms.
- Zero size → sleep, no GL work.
- Content mode with tall content: the grid covers the whole root; `cellSize` grows to keep ≤ 30,000 cells.
- Context lost and restored (test with `WEBGL_lose_context`): resumes, no errors.
- StrictMode double effect: cleanup deletes the GL objects (textures, buffer, program, shaders) but **never calls `loseContext()`**: a canvas returns the same context on the next `getContext`, and the second effect run builds fresh objects in it.

## 14. Docs page (`apps/docs/app/pond/page.tsx`)

- Header "Pond"; lead: "A photo under still water. Move your pointer across it to leave a wake of ripples, or click to drop a stone. Now and then something small lands on the water by itself."
- Hero: `<Pond src="/samples/p15.jpg" width={900} height={1100} alt="A thin waterfall in a mossy gorge, slate stones in front" focus={[0.5, 0.7]} className="mx-auto mt-10 aspect-[4/5] w-full max-w-[24rem] rounded-xl" />` and `import "anwyn/pond.css"`.
- Blueprint caption: "The water is a grid of heights. Each ripple's slope bends the picture underneath by up to 18px and catches the light where it faces it."
- What it does: the grid and the wave equation in plain words; the slopes bending the picture; the open edges; content mode.
- Usage: basic image; content mode:
  ```tsx
  <Pond className="rounded-xl p-10">
    <h3>Still water</h3>
    <p>Anything you put here stays sharp and clickable. The water adds only light.</p>
  </Pond>
  ```
  (render it live with a neutral background `bg-code`); `ambient={false}`; `strength={0.6}`.
- Props table, variables table, accessibility, reduced motion, notes (CORS; WebGL fallback; "content mode can't bend live content, by design").
- Photo credits: end the page with `<PhotoCredits files={["p15.jpg"]} />` (FOUNDATION §6.2, §6.3a), importing it from `../_site/doc`.

## 15. Tests

`water.node.test.ts`:
- `cellSize(400, 500)` = 3 (√6.67 = 2.58, raised to the minimum 3); `cellSize(1600, 1000)` = 8 (√53.3 = 7.30, ceil 8). For both, the interior cell count `(gw − 2) × (gh − 2)` ≤ 30,000.
- A stone in the middle: after 20 steps the ring has moved outward (the cell at the centre + 8 cells has |h| > 1); after 400 steps `stepWater` returns < CALM.
- Symmetry: heights at (c + 5, c) and (c − 5, c) are equal within 1e-4 after 30 steps.
- Absorbing edge: in a 120 × 120 grid, drop a stone (radius 4 cells, depth 380) 10 cells from the left edge and run 150 steps; the total energy Σh² must be under 50% of the same run with `damp` filled with a flat DAMPING (no sponge). This proves the sponge absorbs instead of reflecting.
- `encodeSlopes` on a flat field gives all 128.

`pond.ssr.test.tsx`: image mode renders the img with alt, `data-anwyn-theme="auto"`, state `loading`, the button text "Drop a stone"; content mode renders children text; deterministic.

`pond.dom.test.tsx`: no WebGL in jsdom → state `fallback` (image mode after the image "loads": dispatch `load` on the img) with no button; `className/style/rest/ref`; `theme="dark"` sets `data-anwyn-theme="dark"`; content mode keeps a link inside clickable (click the link: its handler runs); unmount → `assertClean()`.

`test/browser/pond.browser.test.ts`:
- Mount default (`$photo:1`); after 1s state `ready`; screenshot > 20,000 bytes.
- `ambient: false`: after 4s `framesDuring(1000)` = 0; then a click at the centre: frames > 0 in the next 500ms; 5s later frames = 0.
- With ambient on (default): scroll the stage out of view → frames = 0 over 1s.
- Reduced motion: state `still`, frames = 0 over 1s; screenshot differs from a plain-image screenshot of the same fixture (bytes differ by > 1%), proving the frozen ring.
- Dark: computed `--anwyn-pond-glint` on the root is `#dfeae6`.
- Context loss: `page.evaluate` → `canvas.getContext("webgl").getExtension("WEBGL_lose_context").loseContext()`, wait 100ms, `restoreContext()`, wait 500ms, click: frames > 0 and no errors.
- Content mode: mount with `children: "$text:2"`, state `ready`, no errors.
- Unmount → frames = 0.

## 16. Acceptance checklist

- [ ] At rest the picture looks exactly like the image with a whisper of tint (side by side, you'd struggle to tell).
- [ ] Ripples bend the picture smoothly at any DPR, with soft highlights on crests facing up-left and gentle shading on the far slopes; no banding, no pixel stair-steps.
- [ ] Rings fade before the edges and never bounce back off the frame.
- [ ] Pointer wake feels continuous at any speed (no dotted trails).
- [ ] Ambient drops are small and unhurried; the loop sleeps between them.
- [ ] Content mode: content sharp and interactive, light moving over it.
- [ ] Reduced motion: one frozen ring, nothing moves.
- [ ] Fallbacks (no WebGL, CORS, load error) show the plain picture with no console errors beyond one dev warning.
- [ ] Light and dark defaults both calm; colours come only from the CSS variables.
- [ ] Tests pass; no `any`; no colour literals in TSX.
