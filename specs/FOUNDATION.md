# Foundation brief

One implementer does this before any of the seven pieces is built (dust, develop, pond, letter, sundial, lit-text, anatomy). Read `CONVENTIONS.md` first; this file implements it. Everything here is decided: if something seems to need a choice, follow the text literally and note the doubt in your hand-off.

Machine notes (Windows 11, Git Bash, Node 24.12, npm 11.16):
- Windows Application Control blocks rollup's native binary; `rollup` is aliased to `@rollup/wasm-node` in `packages/anwyn/package.json`. Keep that alias. Do not add Vite, Vitest or anything that pulls in rolldown (also a native binary; untested here). That is why the tests use Node's own test runner with `tsx` (esbuild, known to work here).
- Chrome is at `C:/Program Files/Google/Chrome/Application/chrome.exe`. Never download a browser.
- A docs dev server is already running on port 3000. Do not start another. Do not start the portfolio's dev server.
- Never add Co-Authored-By or any Claude attribution to commits.

Phases:
- **F1 (blocking):** §1 to §7. Infrastructure and pre-wiring. When F1 is merged, the seven piece implementers and the blueprint implementer start in parallel.
- **F2 (parallel with the pieces):** §8, the retrofit of reading line, rose and holo card. Touches only those three pieces' folders, their docs pages and their tests.

File ownership after F1 (so parallel work never collides):

| Who | Owns |
|---|---|
| Piece implementer `<name>` | `packages/anwyn/src/<name>/**`, `packages/anwyn/test/browser/<name>.browser.test.ts`, `apps/docs/app/<name>/**` |
| Blueprint implementer | `apps/docs/app/_site/blueprint/*.tsx` except `kit.tsx` and `index.tsx` (see `blueprints.md`) |
| Retrofit (F2) | `packages/anwyn/src/{reading-line,rose,holo-card}/**`, their browser tests, `apps/docs/app/{reading-line,rose,holo-card}/**` |
| Nobody after F1 | everything else (`internal/`, configs, `package.json`, `tsup.config.ts`, harness, `_site/doc.tsx`, `_site/registry.ts`, `_site/samples.ts`, `public/samples/`, layout, home). If a piece truly needs a change there, it asks. |

---

## 1. Shared internal helpers

Folder `packages/anwyn/src/internal/`. Not an entry, not exported from the package. No file here starts with `"use client"` (the entries do). Each file below is given in full or nearly so; write it exactly, keep the JSDoc.

### 1.1 `cx.ts`

```ts
/** Joins class names, skipping empty ones. */
export function cx(...names: (string | false | null | undefined)[]): string {
  let out = "";
  for (const name of names) if (name) out = out ? `${out} ${name}` : name;
  return out;
}
```

### 1.2 `math.ts`

```ts
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const invLerp = (a: number, b: number, x: number): number => (b === a ? 0 : (x - a) / (b - a));

/** Hermite smoothstep between edges e0 and e1. */
export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp(invLerp(e0, e1, x));
  return t * t * (3 - 2 * t);
}

export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
export const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2;
/** Overshoots a little past 1 before settling. c1 = 1.70158 is the classic amount; smaller is gentler. */
export function easeOutBack(t: number, c1 = 1.70158): number {
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/** Moves `current` toward `target`, frame-rate independent. `lambda` is in 1/s: higher is quicker. */
export const damp = (current: number, target: number, lambda: number, dt: number): number =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/** A small, fast seeded PRNG. Same seed, same sequence, on the server and in every browser. Returns [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a hash of a string or number, as an unsigned 32-bit integer. For seeding. */
export function hash32(input: string | number): number {
  const s = String(input);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
```

### 1.3 `media.ts`

```ts
import { useCallback, useSyncExternalStore } from "react";

/** "auto" follows the visitor's system setting. */
export type Theme = "auto" | "light" | "dark";
export type Scheme = "light" | "dark";

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
export const PREFERS_DARK = "(prefers-color-scheme: dark)";

/** A media query's live value. `serverValue` is used on the server and during hydration. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  const get = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, get, () => serverValue);
}

/** True when the visitor asks for reduced motion. False on the server. */
export const useReducedMotion = (): boolean => useMediaQuery(REDUCED_MOTION);

/** The scheme to draw in: the prop if forced, else the system's. "light" on the server. */
export function useColorScheme(theme: Theme): Scheme {
  const dark = useMediaQuery(PREFERS_DARK);
  return theme === "auto" ? (dark ? "dark" : "light") : theme;
}

/** For event handlers and effects: the current reduced-motion setting. */
export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches;
```

### 1.4 `ref.ts`

```ts
import { useCallback, useEffect, useLayoutEffect, useRef, type Ref, type RefCallback, type RefObject } from "react";

/** useLayoutEffect in the browser, useEffect on the server (no warning). */
export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const noop = (): void => {};

function assign<T>(ref: Ref<T> | undefined, node: T | null): () => void {
  if (typeof ref === "function") {
    const cleanup = ref(node);
    return typeof cleanup === "function" ? cleanup : () => void ref(null);
  }
  if (ref) {
    ref.current = node;
    return () => {
      ref.current = null;
    };
  }
  return noop;
}

/** One callback ref that sets both refs. Uses React 19's ref cleanup. */
export function useMergedRefs<T>(a: Ref<T> | undefined, b: Ref<T> | undefined): RefCallback<T> {
  return useCallback(
    (node: T | null) => {
      const undoA = assign(a, node);
      const undoB = assign(b, node);
      return () => {
        undoA();
        undoB();
      };
    },
    [a, b],
  );
}

/** A ref that always holds the latest value, for reading props inside long-lived effects. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useIsoLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
```

`typeof window` checks are the one allowed way to touch the browser at module scope (CONVENTIONS §7.1 permits `typeof` checks; they do not read anything).

### 1.5 `dom-id.ts`

```ts
import { useId } from "react";

/** A unique id safe to use in CSS `url(#...)` and selectors: `${prefix}-${sanitised useId}`. */
export function useDomId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}
```

### 1.6 `sr-only.ts`

```ts
import type { CSSProperties } from "react";

/** Visually hidden but read by screen readers. Works without any stylesheet. */
export const srOnly: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
};
```

### 1.7 `dev.ts`

```ts
const warned = new Set<string>();

function isDev(): boolean {
  try {
    // Bundlers replace this expression; without one, `process` may not exist.
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/** Logs a warning once per key, in development only. */
export function warnOnce(key: string, message: string): void {
  if (!isDev() || warned.has(key)) return;
  warned.add(key);
  console.warn(`[anwyn] ${message}`);
}
```

### 1.8 `in-view.ts`

```ts
import { useEffect, useState, type RefObject } from "react";

export interface InViewOptions {
  /** As IntersectionObserver's rootMargin. Default "0px". */
  rootMargin?: string;
  /** 0 to 1: how much must be visible. Default 0. */
  threshold?: number;
}

/** Calls `onChange` whenever `el` enters or leaves the viewport. Returns a function that stops watching. */
export function observeInView(el: Element, onChange: (inView: boolean) => void, options: InViewOptions = {}): () => void {
  if (typeof IntersectionObserver === "undefined") {
    onChange(true);
    return () => {};
  }
  const threshold = options.threshold ?? 0;
  const io = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      if (entry) onChange(entry.isIntersecting && entry.intersectionRatio >= threshold);
    },
    { rootMargin: options.rootMargin ?? "0px", threshold },
  );
  io.observe(el);
  return () => io.disconnect();
}

/** Whether the element is in view. With `once`, stays true after the first time. False on the server. */
export function useInView(ref: RefObject<Element | null>, options: InViewOptions & { once?: boolean } = {}): boolean {
  const [inView, setInView] = useState(false);
  const { rootMargin, threshold, once } = options;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let stop = (): void => {};
    stop = observeInView(
      el,
      (v) => {
        setInView(v);
        if (v && once) stop();
      },
      { rootMargin, threshold },
    );
    return () => stop();
  }, [ref, rootMargin, threshold, once]);
  return inView;
}
```

### 1.9 `loop.ts`

```ts
import { observeInView } from "./in-view";

export interface Loop {
  /** Starts the loop if it's asleep. Safe to call often (from every pointermove). */
  wake(): void;
  /** Stops for good and releases everything. */
  dispose(): void;
  /** True while a frame is scheduled. */
  readonly running: boolean;
}

export interface LoopOptions {
  /**
   * Called once per frame while awake. `dt` is in seconds, clamped to 0..0.05 (the first frame after
   * waking gets 1/60). `now` is the rAF timestamp in ms. Return true to keep going, false to sleep.
   */
  step: (dt: number, now: number) => boolean;
  /** When given, the loop pauses while this element is out of view. */
  target?: Element | null;
  /** Margin for the view check. Default "100px". */
  rootMargin?: string;
}

/**
 * A requestAnimationFrame loop that sleeps when nothing moves, pauses while its element is offscreen
 * or the tab is hidden, and resumes where it was (no time jump) when it comes back.
 */
export function createLoop({ step, target, rootMargin = "100px" }: LoopOptions): Loop {
  let raf = 0;
  let last = -1;
  let awake = false;
  let visible = !target;
  let hidden = document.hidden;
  let disposed = false;

  const canRun = (): boolean => visible && !hidden && !disposed;
  const frame = (now: number): void => {
    raf = 0;
    if (!canRun()) return;
    const dt = last < 0 ? 1 / 60 : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    awake = step(dt, now);
    if (awake) raf = requestAnimationFrame(frame);
    else last = -1;
  };
  const schedule = (): void => {
    if (!raf && canRun()) raf = requestAnimationFrame(frame);
  };
  const pause = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = -1;
  };
  const onVisibility = (): void => {
    hidden = document.hidden;
    if (hidden) pause();
    else if (awake) schedule();
  };
  document.addEventListener("visibilitychange", onVisibility);
  const unobserve = target
    ? observeInView(
        target,
        (v) => {
          visible = v;
          if (!v) pause();
          else if (awake) schedule();
        },
        { rootMargin },
      )
    : () => {};

  return {
    wake() {
      awake = true;
      schedule();
    },
    dispose() {
      disposed = true;
      pause();
      document.removeEventListener("visibilitychange", onVisibility);
      unobserve();
    },
    get running() {
      return raf !== 0;
    },
  };
}

/**
 * Runs a simulation at a fixed rate whatever the screen's refresh rate. Call `advance(dt, step)` once per
 * frame with a stable `step` function (not an inline arrow: no per-frame allocation). At most `maxSteps`
 * steps per frame; time beyond that is dropped, so a slow frame slows the simulation instead of exploding it.
 */
export function createFixedStep(hz = 60, maxSteps = 4) {
  const h = 1 / hz;
  let acc = 0;
  return {
    h,
    advance(dt: number, stepFn: (h: number) => void): number {
      acc = Math.min(acc + dt, h * maxSteps);
      let n = 0;
      while (acc >= h - 1e-9) {
        stepFn(h);
        acc -= h;
        n++;
      }
      return n;
    },
    reset() {
      acc = 0;
    },
  };
}
```

### 1.10 `scroll.ts`

```ts
type Listener = () => void;

interface Entry {
  read: Listener;
  write: Listener | undefined;
}

// Shared by every instance on the page: one scroll and one resize listener, one rAF per frame.
// Created on first subscribe, removed on last unsubscribe; never touched on the server.
let entries: Set<Entry> | null = null;
let raf = 0;
const read = (entry: Entry): void => entry.read();
const write = (entry: Entry): void => entry.write?.();
const run = (): void => {
  raf = 0;
  // Every instance reads layout first, then every instance writes, so reads never follow writes.
  entries?.forEach(read);
  entries?.forEach(write);
};
const request = (): void => {
  if (!raf) raf = requestAnimationFrame(run);
};

/**
 * Calls `listener` once per animation frame in which the page (or any scroll container, via capture)
 * scrolled or the window resized, and once right after subscribing. Returns an unsubscribe function.
 * With `write`, the frame runs in two phases: every subscriber's `listener` (reads layout), then every
 * subscriber's `write` (writes styles). Use it when you write styles that others could read back.
 */
export function subscribeScrollFrame(listener: Listener, write?: Listener): () => void {
  if (!entries) {
    entries = new Set();
    window.addEventListener("scroll", request, { passive: true, capture: true });
    window.addEventListener("resize", request, { passive: true });
  }
  const entry: Entry = { read: listener, write };
  entries.add(entry);
  request();
  return () => {
    if (!entries) return;
    entries.delete(entry);
    if (entries.size) return;
    window.removeEventListener("scroll", request, { capture: true });
    window.removeEventListener("resize", request);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    entries = null;
  };
}
```

The second argument exists for pieces that write styles from the scroll frame: Anatomy (reads the element's rectangle, then moves its drawing) and Lit text (reads its rectangle, then writes `--anwyn-lit-p`). Letter, Sundial and Develop only read in their scroll frames (rectangles; any change goes through React state), so they pass only the first.

### 1.11 `canvas.ts`

```ts
export const MAX_DPR = 2;
export const MAX_PIXELS = 4_000_000;

export interface CanvasSize {
  cssWidth: number;
  cssHeight: number;
  /** The ratio actually used: capped at MAX_DPR and lowered so width × height ≤ MAX_PIXELS. */
  dpr: number;
  width: number;
  height: number;
}

/** The device pixel ratio to draw at for a box of this size. */
export function fitDpr(cssWidth: number, cssHeight: number, maxDpr = MAX_DPR, maxPixels = MAX_PIXELS): number {
  const base = Math.min(window.devicePixelRatio || 1, maxDpr);
  const area = cssWidth * cssHeight * base * base;
  return area > maxPixels ? Math.sqrt(maxPixels / (cssWidth * cssHeight)) : base;
}

/**
 * Keeps a canvas's backing store matched to its CSS size and the screen's pixel ratio. Calls `onResize`
 * after every change (including a DPR change when the window moves to another screen), with zeros when
 * the canvas has no size. Sets canvas.width/height itself. Returns a function that stops watching.
 */
export function observeCanvasSize(
  canvas: HTMLCanvasElement,
  onResize: (size: CanvasSize) => void,
  options: { maxDpr?: number; maxPixels?: number } = {},
): () => void {
  let cssWidth = 0;
  let cssHeight = 0;
  const apply = (): void => {
    const dpr = cssWidth && cssHeight ? fitDpr(cssWidth, cssHeight, options.maxDpr, options.maxPixels) : 1;
    const width = Math.round(cssWidth * dpr);
    const height = Math.round(cssHeight * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    onResize({ cssWidth, cssHeight, dpr, width, height });
  };
  const ro = new ResizeObserver((entries) => {
    const box = entries[entries.length - 1]?.contentRect;
    if (!box) return;
    cssWidth = box.width;
    cssHeight = box.height;
    apply();
  });
  ro.observe(canvas);

  let query: MediaQueryList | null = null;
  const watchDpr = (): void => {
    query?.removeEventListener("change", onDpr);
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", onDpr);
  };
  function onDpr(): void {
    watchDpr();
    apply();
  }
  watchDpr();

  return () => {
    ro.disconnect();
    query?.removeEventListener("change", onDpr);
  };
}
```

### 1.12 `image.ts`

```ts
/** Resolves when the <img> has loaded and decoded; rejects if it fails to load or the signal aborts. */
export function whenImageReady(img: HTMLImageElement, signal: AbortSignal): Promise<void> {
  const decode = (): Promise<void> => img.decode().catch(() => undefined);
  if (img.complete) return img.naturalWidth > 0 ? decode() : Promise.reject(new Error("image failed to load"));
  return new Promise<void>((resolve, reject) => {
    img.addEventListener("load", () => void decode().then(resolve), { once: true, signal });
    img.addEventListener("error", () => reject(new Error("image failed to load")), { once: true, signal });
    signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  });
}

export interface Crop {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * The part of a source image that `object-fit: cover` shows in a box, with `object-position` focus
 * (0..1 each way, 0.5 centred). Same maths as CSS, so a canvas lines up with the <img> under it.
 */
export function coverCrop(srcW: number, srcH: number, dstW: number, dstH: number, focusX = 0.5, focusY = 0.5): Crop {
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const sw = dstW / scale;
  const sh = dstH / scale;
  return { sx: (srcW - sw) * focusX, sy: (srcH - sh) * focusY, sw, sh };
}

/**
 * Average colours of a cols × rows grid laid over the crop, as RGBA bytes, row by row. Draws the crop at
 * `supersample`× the grid size with high-quality smoothing, then box-averages each cell, so every cell is
 * a true average rather than one sampled pixel. Returns null when pixels can't be read (a cross-origin
 * image without CORS taints the canvas) or there is no 2D context.
 */
export function sampleGrid(img: CanvasImageSource, crop: Crop, cols: number, rows: number, supersample = 4): Uint8ClampedArray | null {
  const w = cols * supersample;
  const h = rows * supersample;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, w, h).data;
  } catch {
    return null; // SecurityError: tainted by a cross-origin image
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
  const out = new Uint8ClampedArray(cols * rows * 4);
  const n = supersample * supersample;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let R = 0, G = 0, B = 0, A = 0;
      for (let y = 0; y < supersample; y++) {
        let p = ((r * supersample + y) * w + c * supersample) * 4;
        for (let x = 0; x < supersample; x++, p += 4) {
          R += data[p]; G += data[p + 1]; B += data[p + 2]; A += data[p + 3];
        }
      }
      const o = (r * cols + c) * 4;
      out[o] = R / n; out[o + 1] = G / n; out[o + 2] = B / n; out[o + 3] = A / n;
    }
  }
  return out;
}

/**
 * The crop drawn into a new canvas of exactly width × height device pixels, high-quality smoothing.
 * For uploading as a WebGL texture. Null without a 2D context.
 */
export function drawCrop(img: CanvasImageSource, crop: Crop, width: number, height: number): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}
```

(The `let R = 0, G = 0 ...` line may be split to satisfy the formatter; behaviour unchanged.)

### 1.13 `colour.ts`

```ts
/**
 * Resolves CSS colour variables, as computed on `host`, to RGBA bytes: 4 per name, in order. Works for
 * any colour syntax the browser knows (hex, rgb(), oklab(), color-mix(), light-dark(), currentColor),
 * because the browser resolves it on a probe element and a 1 × 1 canvas converts it to sRGB bytes.
 * A variable that isn't set comes back as transparent black. Null without a 2D context (jsdom).
 */
export function readCssColours(host: HTMLElement, names: readonly string[]): Uint8ClampedArray | null {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  host.appendChild(probe);
  const out = new Uint8ClampedArray(names.length * 4);
  try {
    names.forEach((name, i) => {
      probe.style.color = `var(${name}, rgb(0 0 0 / 0))`;
      const resolved = getComputedStyle(probe).color;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "rgb(0 0 0 / 0)";
      ctx.fillStyle = resolved;
      ctx.fillRect(0, 0, 1, 1);
      out.set(ctx.getImageData(0, 0, 1, 1).data, i * 4);
    });
  } finally {
    probe.remove();
    canvas.width = 0;
    canvas.height = 0;
  }
  return out;
}

/** A unitless number from a CSS variable on `host`, or `fallback` if unset or not a number. */
export function readCssNumber(host: HTMLElement, name: string, fallback: number): number {
  const value = parseFloat(getComputedStyle(host).getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}
```

### 1.14 `theme.css`

```css
/*
 * Anwyn · shared theme variant. Imported at the top of every themed piece's stylesheet:
 *   @import "../internal/theme.css";
 * Then inside a rule:  @variant anwyn-dark { --anwyn-x-y: <dark value>; }
 * Applies when data-anwyn-theme="dark", or "auto" while the system prefers dark.
 * Emits no CSS by itself.
 */
@custom-variant anwyn-dark {
  &:where([data-anwyn-theme="dark"]) {
    @slot;
  }
  @media (prefers-color-scheme: dark) {
    &:where([data-anwyn-theme="auto"]) {
      @slot;
    }
  }
}
```

`build-css.mjs` compiles `src/<name>/<name>.css` only, so `internal/theme.css` is never compiled on its own (there is no `src/internal/internal.css`). Do not add one.

### 1.15 Code splitting (tsup)

esbuild splits shared code into chunks when more than one entry imports it (`splitting` is on by default for ESM in tsup 8.5; make it explicit). Chunks get a readable folder. Replace `packages/anwyn/tsup.config.ts` with:

```ts
import { defineConfig } from "tsup";
import pkg from "./package.json" with { type: "json" };

// Kept by the minifier (it starts with /*!), so the copyright notice the MIT
// licence requires travels with every copy of the built code.
const notice = `/*! anwyn v${pkg.version} | MIT License | (c) Suraj Pathak | https://github.com/surajpathakcs/anwyn */`;

// One entry per component, so importing one never pulls in the others. Small private helpers
// shared by several (src/internal) are split into dist/_chunks and loaded only by the entries
// that use them. Each entry's "use client" line is kept at the top of its file (checked by
// scripts/check-dist.mjs).
export default defineConfig({
  entry: {
    "reading-line": "src/reading-line/index.tsx",
    rose: "src/rose/index.tsx",
    "holo-card": "src/holo-card/index.tsx",
    dust: "src/dust/index.tsx",
    develop: "src/develop/index.tsx",
    pond: "src/pond/index.tsx",
    letter: "src/letter/index.tsx",
    sundial: "src/sundial/index.tsx",
    "lit-text": "src/lit-text/index.tsx",
    anatomy: "src/anatomy/index.tsx",
  },
  format: ["esm"],
  target: "es2020",
  dts: true,
  sourcemap: true,
  minify: true,
  splitting: true,
  external: ["react", "react-dom"],
  banner: { js: notice },
  esbuildOptions(options) {
    options.chunkNames = "_chunks/[name]-[hash]";
  },
});
```

**Verify after the first build:** every `dist/<entry>.js` must start with the notice and then `"use client";` (esbuild keeps directives at the top of entry chunks). `check-dist.mjs` (§2.3) enforces it. If it ever fails because of splitting, set `splitting: false` (each entry then inlines its helpers; a few KB duplicated) and record that in `LOG.md`. Do not post-process the JS to insert the directive (it would break the source maps).

---

## 2. Package wiring

### 2.1 `packages/anwyn/package.json`

Replace `keywords`, `exports`, `scripts` and `devDependencies` with the following; keep every other field as it is.

```json
{
  "keywords": [
    "react", "ui", "components", "canvas", "webgl", "animation", "scroll",
    "reading progress", "table of contents", "rose", "holographic", "card",
    "pixel", "mosaic", "dust", "polaroid", "instant photo", "ripple", "water",
    "letter", "wax seal", "sundial", "sun position", "scroll text",
    "anatomy", "measurements", "spacing", "redline", "overlay"
  ],
  "exports": {
    "./reading-line": { "types": "./dist/reading-line.d.ts", "import": "./dist/reading-line.js" },
    "./reading-line.css": "./dist/reading-line.css",
    "./rose": { "types": "./dist/rose.d.ts", "import": "./dist/rose.js" },
    "./holo-card": { "types": "./dist/holo-card.d.ts", "import": "./dist/holo-card.js" },
    "./holo-card.css": "./dist/holo-card.css",
    "./dust": { "types": "./dist/dust.d.ts", "import": "./dist/dust.js" },
    "./dust.css": "./dist/dust.css",
    "./develop": { "types": "./dist/develop.d.ts", "import": "./dist/develop.js" },
    "./develop.css": "./dist/develop.css",
    "./pond": { "types": "./dist/pond.d.ts", "import": "./dist/pond.js" },
    "./pond.css": "./dist/pond.css",
    "./letter": { "types": "./dist/letter.d.ts", "import": "./dist/letter.js" },
    "./letter.css": "./dist/letter.css",
    "./sundial": { "types": "./dist/sundial.d.ts", "import": "./dist/sundial.js" },
    "./sundial.css": "./dist/sundial.css",
    "./lit-text": { "types": "./dist/lit-text.d.ts", "import": "./dist/lit-text.js" },
    "./lit-text.css": "./dist/lit-text.css",
    "./anatomy": { "types": "./dist/anatomy.d.ts", "import": "./dist/anatomy.js" },
    "./anatomy.css": "./dist/anatomy.css",
    "./package.json": "./package.json"
  },
  "scripts": {
    "build": "node -e \"require('fs').rmSync('dist', { recursive: true, force: true })\" && tsup && node scripts/build-css.mjs && node scripts/check-dist.mjs",
    "dev": "tsup --watch",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "test": "npm run test:node && npm run test:dom",
    "test:node": "node --import tsx --test \"src/**/*.node.test.ts\" \"src/**/*.ssr.test.tsx\"",
    "test:dom": "node --import tsx --import ./test/setup-dom.ts --test \"src/**/*.dom.test.tsx\"",
    "test:browser": "node scripts/build-harness.mjs && node --import tsx --test --test-concurrency=1 \"test/browser/*.browser.test.ts\"",
    "prepublishOnly": "npm run typecheck && npm run lint && npm test && npm run build"
  },
  "devDependencies": {
    "@eslint-community/eslint-plugin-eslint-comments": "^4.8.1",
    "@eslint/js": "^10.0.1",
    "@tailwindcss/cli": "^4",
    "@testing-library/dom": "^10.4.2",
    "@testing-library/react": "^16.3.3",
    "@types/node": "^24",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "esbuild": "^0.27",
    "eslint": "^10.17.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "global-jsdom": "^31.0.0",
    "jsdom": "^31.3.0",
    "playwright-core": "^1.66.1",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "rollup": "npm:@rollup/wasm-node@^4",
    "tailwindcss": "^4",
    "tsup": "^8.5.1",
    "tsx": "^4.23.16",
    "typescript": "^5",
    "typescript-eslint": "^8.76.0"
  }
}
```

Notes:
- `esbuild ^0.27` matches the copy tsup already installed, so no second binary.
- `eslint-plugin-jsx-a11y` is deliberately not used: its peer range stops at ESLint 9. Accessibility is covered by the tests and the review checklist.
- `test:browser` expects `dist/` to exist (run `npm run build` first; CI does).
- The `"src/**/..."` globs are expanded by Node's test runner itself (Node 22+), so they work the same in cmd, PowerShell and bash.

Root `package.json` scripts become:

```json
{
  "dev": "npm run dev -w docs",
  "build": "npm run build -w anwyn && npm run build -w docs",
  "typecheck": "npm run typecheck --workspaces --if-present",
  "lint": "npm run lint --workspaces --if-present",
  "test": "npm run test -w anwyn",
  "test:browser": "npm run test:browser -w anwyn"
}
```

Run `npm install` at the root once, after editing both files, and commit the updated `package-lock.json`.

### 2.2 `packages/anwyn/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noEmit": true,
    "isolatedModules": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src", "test", "tsup.config.ts"],
  "exclude": ["test/browser"]
}
```

`test/browser` imports the built `dist/`, which doesn't exist when `typecheck` runs first in CI, so it's excluded from `tsc` and linted without type information (§3).

### 2.3 `packages/anwyn/scripts/check-dist.mjs`

Runs at the end of `build`. Fails (exit 1, one line per problem) if any check fails.

```js
// Checks the built package is what package.json promises: every export exists, every component
// entry starts with the licence notice and "use client", every stylesheet is compiled (no Tailwind
// directives left), and no entry imports another entry (each piece stays standalone).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const problems = [];
const entries = [];

for (const [subpath, target] of Object.entries(pkg.exports)) {
  if (subpath === "./package.json") continue;
  const files = typeof target === "string" ? [target] : [target.import, target.types];
  for (const file of files) if (!existsSync(file)) problems.push(`${subpath}: missing ${file}`);
  if (typeof target !== "string") entries.push(target.import);
}

const head = /^\/\*![^]*?\*\/\s*"use client";/;
for (const file of entries) {
  if (!existsSync(file)) continue;
  const js = readFileSync(file, "utf8");
  if (!head.test(js)) problems.push(`${file}: must start with the notice and then "use client"`);
  for (const other of entries) {
    const name = other.replace("./dist/", "");
    if (other !== file && js.includes(`"./${name}"`)) problems.push(`${file}: imports another entry (${name})`);
  }
}

for (const file of readdirSync("dist").filter((f) => f.endsWith(".css"))) {
  const css = readFileSync(join("dist", file), "utf8");
  if (/@variant|@custom-variant|@slot|@import/.test(css)) problems.push(`dist/${file}: uncompiled directive left`);
  if (!css.includes(".anwyn-")) problems.push(`dist/${file}: no .anwyn- rules`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`dist ok: ${entries.length} entries`);
```

`build-css.mjs` needs no change.

### 2.4 Stub entries for the seven pieces

Create these so the build, the docs and the tests work before the pieces exist. Each piece implementer replaces their own folder's files completely.

`packages/anwyn/src/<name>/index.tsx` for `name` in dust, develop, pond, letter, sundial, lit-text, with `<Name>` = Dust, Develop, Pond, Letter, Sundial, LitText and `<short>` = dust, develop, pond, letter, sundial, lit (Anatomy's stub differs; it follows below):

```tsx
"use client";

import type { ComponentPropsWithRef } from "react";
import { cx } from "../internal/cx";

/** Placeholder until <Name> is built. Renders an empty root. */
export type <Name>Props = ComponentPropsWithRef<"div">;

/** Placeholder until <Name> is built. */
export function <Name>({ className, ...rest }: <Name>Props) {
  return <div {...rest} className={cx("anwyn-<short>", className)} data-anwyn-stub="" />;
}
```

`packages/anwyn/src/<name>/<name>.css`:

```css
/* Anwyn · <Name>. Placeholder until the piece is built. */
@import "../internal/theme.css";

.anwyn-<short> {
  display: block;
}
```

Anatomy wraps one element and renders nothing of its own around it, so its stub passes the child through. `packages/anwyn/src/anatomy/index.tsx`:

```tsx
"use client";

import type { ReactElement } from "react";

/** Placeholder until Anatomy is built. */
export interface AnatomyProps {
  /** The one element to measure. */
  children: ReactElement;
}

/** Placeholder until Anatomy is built. Renders its child unchanged. */
export function Anatomy({ children }: AnatomyProps) {
  return children;
}
```

`packages/anwyn/src/anatomy/anatomy.css`:

```css
/* Anwyn · Anatomy. Placeholder until the piece is built. */
@import "../internal/theme.css";

.anwyn-an {
  display: none;
}
```

---

## 3. Lint

`packages/anwyn/eslint.config.mjs`:

```js
import js from "@eslint/js";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

// Colour literals belong in the stylesheets (or a colours.ts of documented defaults), never in components.
const colourLiteral = {
  selector: "Literal[value=/^(#[0-9a-fA-F]{3,8}|rgba?\\(|hsla?\\(|oklch\\(|oklab\\()/]",
  message: "Colours live in CSS variables (CONVENTIONS §6). Use a --anwyn-* variable, or a colours.ts default.",
};
const colourTemplate = {
  selector: "TemplateElement[value.raw=/(^|[^\\w-])(#[0-9a-fA-F]{6}|rgba?\\()/]",
  message: "Colours live in CSS variables (CONVENTIONS §6).",
};

export default defineConfig([
  globalIgnores(["dist/**", "test/browser/dist/**"]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  reactHooks.configs.flat.recommended,
  comments.recommended,
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-expect-error": "allow-with-description", minimumDescriptionLength: 10 }],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@eslint-community/eslint-comments/require-description": ["error", { ignore: [] }],
      "@eslint-community/eslint-comments/no-unlimited-disable": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
    },
  },
  {
    files: ["src/**/*.tsx"],
    rules: { "no-restricted-syntax": ["error", colourLiteral, colourTemplate] },
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "test/**"],
    rules: {
      "no-restricted-syntax": "off",
      "@typescript-eslint/no-floating-promises": "off", // node:test's describe/it return promises
    },
  },
  {
    files: ["**/*.mjs", "test/browser/**"],
    extends: [tseslint.configs.disableTypeChecked],
  },
]);
```

If a rule from `strictTypeChecked` fires on the existing three components, fix the code (that's the retrofit's job in F2, so during F1 add the three folders to a temporary override block that sets the offending rules to `"warn"`, with a comment `// TEMP until F2 retrofit`; F2 removes the block). New pieces get no such block.

Add `"lint": "eslint ."` already done in §2.1. The docs app keeps its own config.

---

## 4. Tests

### 4.1 Layout

```
packages/anwyn/test/
  setup-dom.ts        jsdom + stubs, loaded with --import for *.dom.test.tsx
  stubs.ts            controllable fakes: matchMedia, IntersectionObserver, ResizeObserver, rAF, timers check
  browser/
    index.html        page that loads the harness and every built stylesheet
    harness.tsx       mounts any piece by name with fixture content
    server.ts         tiny static server
    helpers.ts        launch Chrome, open the harness, measure frames, collect errors
    pieces.browser.test.ts   every existing piece mounts cleanly (example)
    rose.browser.test.ts     example smoke test (F1 writes it; F2 extends)
packages/anwyn/scripts/build-harness.mjs
```

### 4.2 `test/setup-dom.ts`

```ts
import globalJsdom from "global-jsdom";
import { installStubs } from "./stubs";

globalJsdom(undefined, { url: "http://localhost/", pretendToBeVisual: true });
installStubs();
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
```

### 4.3 `test/stubs.ts`

Exports, with behaviour:

```ts
/** Installs every stub below onto the jsdom window. Called once by setup-dom.ts. */
export function installStubs(): void;

/** matchMedia: every query starts false. setMedia flips one and fires its change listeners. */
export function setMedia(query: string, matches: boolean): void;

/** rAF: callbacks queue until you step. frames.step(ms = 16.667) runs one frame at now += ms. */
export const frames: {
  step(ms?: number): void;
  run(count: number, ms?: number): void;
  pending(): number;           // callbacks waiting
  now(): number;               // the fake clock (also returned by performance.now())
};

/** IntersectionObserver: nothing is in view until you say so. */
export function intersect(el: Element, isIntersecting: boolean, ratio?: number): void;

/**
 * ResizeObserver: no sizes until you say so. Fires the element's observers with that size, and makes
 * el.getBoundingClientRect (at x 0, y 0 unless the test overrides it), clientWidth/clientHeight and
 * offsetWidth/offsetHeight return it.
 */
export function resize(el: Element, width: number, height: number): void;

/** document.hidden control; fires visibilitychange. */
export function setHidden(hidden: boolean): void;

/**
 * Throws if anything is still live: queued rAF callbacks, active observers (observe without disconnect),
 * pending setTimeout/setInterval created after the last resetStubs(), or window/document listeners added
 * after resetStubs() and not removed (tracked by wrapping addEventListener/removeEventListener).
 */
export function assertClean(): void;

/** Clears queues, observers, listener tracking and media state. Call in beforeEach. */
export function resetStubs(): void;
```

Also stubbed in `installStubs`:
- `HTMLCanvasElement.prototype.getContext = () => null` (silences jsdom's "not implemented" error; every canvas piece must cope with null).
- `HTMLImageElement.prototype.decode = () => Promise.resolve()`.
- `Element.prototype.animate` returning `{ finished: Promise.resolve(), cancel() {}, finish() {} }` cast to `Animation` (the holo card uses it).
- `window.PointerEvent` as a subclass of `MouseEvent` carrying `pointerId`, `pointerType`, `isPrimary`, if jsdom lacks it.
- `Element.prototype.setPointerCapture / releasePointerCapture / hasPointerCapture` no-ops (hasPointerCapture returns false).
- `window.scrollTo` no-op that sets `window.scrollY`.
- `performance.now` returns `frames.now()`.

Implement timers tracking by wrapping `window.setTimeout/clearTimeout/setInterval/clearInterval` and keeping a set of live ids (removed when they fire or are cleared). Implement listener tracking by wrapping `addEventListener`/`removeEventListener` on `window` and `document` only, keyed by `(type, listener, capture)`.

### 4.4 Example tests (write all three; they also cover the retrofit targets)

`src/internal/math.node.test.ts`:

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clamp, hash32, mulberry32, smoothstep } from "./math";
import { coverCrop } from "./image";

describe("math", () => {
  it("clamps", () => {
    assert.equal(clamp(-1), 0);
    assert.equal(clamp(2), 1);
    assert.equal(clamp(5, 0, 10), 5);
  });
  it("smoothsteps", () => {
    assert.equal(smoothstep(0, 1, 0.5), 0.5);
    assert.equal(smoothstep(0, 1, -1), 0);
  });
  it("mulberry32 is deterministic and in [0, 1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const x = a();
      assert.equal(x, b());
      assert.ok(x >= 0 && x < 1);
    }
  });
  it("hash32 is stable", () => {
    assert.equal(hash32("anwyn"), hash32("anwyn"));
    assert.notEqual(hash32("a"), hash32("b"));
  });
  it("coverCrop matches CSS object-fit: cover", () => {
    // 900 × 1100 into a 400 × 400 box, centred: the full width, a centred square of it.
    assert.deepEqual(coverCrop(900, 1100, 400, 400), { sx: 0, sy: 100, sw: 900, sh: 900 });
    // Focus at the top.
    assert.equal(coverCrop(900, 1100, 400, 400, 0.5, 0).sy, 0);
  });
});
```

`src/rose/rose.ssr.test.tsx`:

```tsx
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Rose } from "./index";

describe("Rose on the server", () => {
  it("renders without a DOM and the same every time", () => {
    assert.equal(typeof window, "undefined");
    const a = renderToString(<Rose className="x" />);
    assert.equal(a, renderToString(<Rose className="x" />));
    assert.match(a, /class="x"/);
    assert.match(a, /aria-hidden="true"/);
  });
});
```

`src/rose/rose.dom.test.tsx`:

```tsx
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { cleanup, render } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Rose } from "./index";

describe("Rose", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes className, style, rest props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<Rose ref={ref} className="c" style={{ width: 200 }} data-x="1" />);
    const root = container.firstElementChild as HTMLDivElement;
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("c"));
    assert.equal(root.style.width, "200px");
    assert.equal(root.dataset.x, "1");
  });

  it("copes with no 2D context and leaves nothing running", () => {
    const { container, unmount } = render(
      <StrictMode>
        <Rose />
      </StrictMode>,
    );
    const canvas = container.querySelector("canvas");
    assert.ok(canvas);
    resize(canvas, 300, 400);
    intersect(canvas, true);
    frames.run(3);
    unmount();
    assertClean();
  });

  it("schedules no frames with reduced motion", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container } = render(<Rose />);
    const canvas = container.querySelector("canvas");
    assert.ok(canvas);
    resize(canvas, 300, 400);
    intersect(canvas, true);
    assert.equal(frames.pending(), 0);
  });
});
```

(The first test needs the F2 retrofit of the rose for `ref`/rest props. During F1, mark it `it.todo` with the same body commented out; F2 turns it on.)

### 4.5 Browser smoke tests

`scripts/build-harness.mjs`:

```js
// Bundles test/browser/harness.tsx (React + the built dist/ entries) for the browser smoke tests.
import { build } from "esbuild";

await build({
  entryPoints: ["test/browser/harness.tsx"],
  bundle: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  outfile: "test/browser/dist/harness.js",
  define: { "process.env.NODE_ENV": '"development"' },
  sourcemap: "inline",
  logLevel: "warning",
});
```

`test/browser/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>anwyn harness</title>
    <script>
      // Counts animation frames requested, so tests can tell when a piece sleeps.
      window.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => {
        window.__frames++;
        return raf(cb);
      };
    </script>
    <link rel="stylesheet" href="/pkg/reading-line.css" />
    <link rel="stylesheet" href="/pkg/holo-card.css" />
    <link rel="stylesheet" href="/pkg/dust.css" />
    <link rel="stylesheet" href="/pkg/develop.css" />
    <link rel="stylesheet" href="/pkg/pond.css" />
    <link rel="stylesheet" href="/pkg/letter.css" />
    <link rel="stylesheet" href="/pkg/sundial.css" />
    <link rel="stylesheet" href="/pkg/lit-text.css" />
    <link rel="stylesheet" href="/pkg/anatomy.css" />
    <style>
      body { margin: 0; font: 16px/1.5 system-ui, sans-serif; }
      #spacer-top, #spacer-bottom { height: 150vh; }
      #stage { width: 480px; margin: 0 auto; }
    </style>
  </head>
  <body>
    <div id="spacer-top"></div>
    <div id="stage"></div>
    <div id="spacer-bottom"></div>
    <script type="module" src="/dist/harness.js"></script>
  </body>
</html>
```

`test/browser/harness.tsx` (all ten registered now; the stubs ignore props they don't know, but tests for the seven new pieces are written by their implementers once the pieces exist):

```tsx
import { createRoot, type Root } from "react-dom/client";
import { createElement, type ComponentType } from "react";
import { ReadingLine } from "../../dist/reading-line.js";
import { Rose } from "../../dist/rose.js";
import { HoloCard } from "../../dist/holo-card.js";
import { Dust } from "../../dist/dust.js";
import { Develop } from "../../dist/develop.js";
import { Pond } from "../../dist/pond.js";
import { Letter } from "../../dist/letter.js";
import { Sundial } from "../../dist/sundial.js";
import { LitText } from "../../dist/lit-text.js";
import { Anatomy } from "../../dist/anatomy.js";
```

Behaviour:
- `pieces: Record<string, ComponentType<Record<string, unknown>>>` maps `"reading-line" | "rose" | "holo-card" | "dust" | "develop" | "pond" | "letter" | "sundial" | "lit-text" | "anatomy"` to the imports (cast through `unknown` once, with a comment).
- Fixture photos: `photo(i)` returns a blob URL of a generated 900 × 1100 (even i) or 1100 × 900 (odd i) JPEG drawn on a canvas: a vertical sky gradient (hue `200 + i * 23` mod 360, 40% saturation), three layered hill silhouettes in darker tones, 400 small random-grey speckles from `mulberry32(i + 1)` (inline a copy of the PRNG in the harness; it can't import internal/). Cached per i. Same-origin, so pixels are readable.
- Prop substitution before mounting: any string value `"$photo:N"` anywhere in the props (deep, arrays included) becomes `photo(N)`; the string `"$text:N"` becomes N paragraphs (`<p>` elements) of this text, repeated: "Thank you for coming all this way down the page. I make small, careful things for the web, and I would love to hear what you are making. Write any time; I read every letter."; the string `"$box"` becomes this element (Anatomy's fixture; inline styles are fine in the harness):
  ```tsx
  <div id="box" style={{ display: "flex", gap: 16, padding: "24px 32px", width: 320, boxSizing: "border-box", background: "#e8e6e0" }}>
    <div id="box-a" style={{ width: 64, height: 48, background: "#c9c5bb" }} />
    <div id="box-b" style={{ width: 64, height: 48, background: "#c9c5bb" }} />
    <div id="box-c" data-anwyn-measure="third" style={{ width: 64, height: 48, background: "#c9c5bb" }} />
  </div>
  ```
  (320 × 96 border box; padding 24 top and bottom, 32 left and right; two gaps of 16; the third child is marked.)
- `window.__anwyn = { mount(name, props, options), unmount(), resetFrames(), frames(), ready }`: `mount` awaits fixtures, renders `createElement(pieces[name], props)` into `#stage` (unmounting any previous), sets `data-anwyn-theme`-free page; `options.width` sets `#stage` width (default 480); `options.scrollIntoView` (default true) scrolls the stage to the viewport centre after mount. `frames()` returns `window.__frames`; `resetFrames()` zeroes it.
- Default props when a test passes none: dust `{ src: "$photo:0", alt: "Fixture" }`, develop `{ photos: [0,1,2,3,4].map(i => ({ src: "$photo:" + i, alt: "Fixture " + i, caption: "caption " + i })) }`, pond `{ src: "$photo:1", alt: "Fixture" }`, letter `{ children: "$text:3", seal: "A" }`, sundial `{ latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu", place: "Kathmandu" }`, lit-text `{ children: "The difference between something good and something great is attention to detail." }`, anatomy `{ show: "always", children: "$box" }`, rose `{}`, holo-card `{ label: "Fixture", children: "Card" }`, reading-line `{}` (the harness also renders a 3-section `<article>` with h2s below the stage for it).

`test/browser/server.ts`: `startServer(): Promise<{ url: string; close(): Promise<void> }>` using `node:http` on port 0 (ephemeral). Routes: `/` → `test/browser/index.html`; `/dist/*` → `test/browser/dist/*`; `/pkg/*` → `packages/anwyn/dist/*`; `/fixture.svg` → a generated 900 × 1100 SVG landscape (sky gradient, two hill paths, a sun circle; written inline in server.ts as a string) served **without** any CORS header. Content types for .html, .js, .css, .map, .svg. 404 otherwise. No directory traversal (reject paths containing `..`). Tests that need a cross-origin image start a second server (`startServer()` again: another port is another origin) and pass `"http://127.0.0.1:<port2>/fixture.svg"` as `src`.

`test/browser/helpers.ts`:

```ts
import { chromium, type Browser, type Page } from "playwright-core";

const CHROME: Record<string, string> = {
  win32: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  linux: "/usr/bin/google-chrome",
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
};

/** The installed Chrome (or CHROME_PATH). Never downloads a browser. SwiftShader gives WebGL in headless mode. */
export function launch(): Promise<Browser> {
  return chromium.launch({
    executablePath: process.env.CHROME_PATH ?? CHROME[process.platform],
    headless: true,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--hide-scrollbars"],
  });
}

/** Collects console errors and page errors; call errors() at the end and assert it's empty. */
export function watchErrors(page: Page): () => string[];

/** Opens the harness and waits for window.__anwyn.ready. */
export function openHarness(page: Page, url: string, options?: { reducedMotion?: boolean; dark?: boolean }): Promise<void>;

/** Mounts a piece (props may use "$photo:N" / "$text:N"). */
export function mount(page: Page, name: string, props?: Record<string, unknown>, options?: { width?: number; scrollIntoView?: boolean }): Promise<void>;

/** Frames requested during the next `ms` milliseconds of real time. */
export function framesDuring(page: Page, ms: number): Promise<number>;

/** Byte length of a PNG screenshot of the element: a blank or flat element compresses to a few KB. */
export function screenshotBytes(page: Page, selector: string): Promise<number>;
```

`openHarness` uses `page.emulateMedia({ reducedMotion: reduce ? "reduce" : "no-preference", colorScheme: dark ? "dark" : "light" })` before `page.goto`.

`test/browser/pieces.browser.test.ts` (F1): starts the server and one browser in `before`, closes in `after`; for `rose`, `holo-card`, `reading-line`: mount with defaults, wait 500ms, assert no errors; unmount; `framesDuring(page, 500) === 0`.

`test/browser/rose.browser.test.ts` (F1): mount rose; after 1500ms `screenshotBytes("#stage canvas") > 8000`; `framesDuring(500) > 10` while in view; scroll to top (`window.scrollTo(0, 0)`, stage out of view) then `framesDuring(500) === 0`; reopen with reduced motion: `framesDuring(1000) === 0` and screenshot > 8000; unmount → `framesDuring(500) === 0`; no errors.

Each piece implementer writes `test/browser/<name>.browser.test.ts` in the same shape, with the checks their spec lists.

---

## 5. CI

`.github/workflows/ci.yml` (new; `release.yml` stays as it is):

```yaml
# Type-checks, lints, tests and builds on every push to master and every pull request.
name: CI

on:
  push:
    branches: [master]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: actions/setup-node@v5
        with:
          node-version: 24
          cache: npm

      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm test
      - run: npm run build -w anwyn

      # GitHub's Ubuntu image has Google Chrome installed; the tests never download a browser.
      - run: npm run test:browser
        env:
          CHROME_PATH: /usr/bin/google-chrome

      - run: npm run build -w docs
```

The release workflow runs `prepublishOnly`, which now also lints and runs the unit tests; CI keeps those green, so releases are unaffected.

---

## 6. Docs app

### 6.1 Aliases

`apps/docs/next.config.ts` `turbopack.resolveAlias` gains (keep the existing five; CSS aliases before JS ones, as now):

```ts
"anwyn/dust.css": "../../packages/anwyn/src/dust/dust.css",
"anwyn/dust": "../../packages/anwyn/src/dust/index.tsx",
"anwyn/develop.css": "../../packages/anwyn/src/develop/develop.css",
"anwyn/develop": "../../packages/anwyn/src/develop/index.tsx",
"anwyn/pond.css": "../../packages/anwyn/src/pond/pond.css",
"anwyn/pond": "../../packages/anwyn/src/pond/index.tsx",
"anwyn/letter.css": "../../packages/anwyn/src/letter/letter.css",
"anwyn/letter": "../../packages/anwyn/src/letter/index.tsx",
"anwyn/sundial.css": "../../packages/anwyn/src/sundial/sundial.css",
"anwyn/sundial": "../../packages/anwyn/src/sundial/index.tsx",
"anwyn/lit-text.css": "../../packages/anwyn/src/lit-text/lit-text.css",
"anwyn/lit-text": "../../packages/anwyn/src/lit-text/index.tsx",
"anwyn/anatomy.css": "../../packages/anwyn/src/anatomy/anatomy.css",
"anwyn/anatomy": "../../packages/anwyn/src/anatomy/index.tsx",
```

`apps/docs/tsconfig.json` `paths` gains:

```json
"anwyn/dust": ["../../packages/anwyn/src/dust/index.tsx"],
"anwyn/develop": ["../../packages/anwyn/src/develop/index.tsx"],
"anwyn/pond": ["../../packages/anwyn/src/pond/index.tsx"],
"anwyn/letter": ["../../packages/anwyn/src/letter/index.tsx"],
"anwyn/sundial": ["../../packages/anwyn/src/sundial/index.tsx"],
"anwyn/lit-text": ["../../packages/anwyn/src/lit-text/index.tsx"],
"anwyn/anatomy": ["../../packages/anwyn/src/anatomy/index.tsx"]
```

Check the running dev server on port 3000 picks up `@import "../internal/theme.css"` and `@variant` through the `@tailwindcss/turbopack` loader (open `/dust` after §6.4; no CSS error overlay). If the loader can't resolve the relative import, report it; do not work around it by duplicating the variant.

### 6.2 Shared doc parts: `apps/docs/app/_site/doc.tsx`

Move `Code`, `C` and `Table` out of the three existing pages into this file (identical markup), and add:

```tsx
export const h2 = "mt-20 text-2xl font-medium tracking-tight";
export const h3 = "mt-10 text-lg font-medium tracking-tight";
export const p = "mt-4 leading-7 text-foreground/85";

/** Eyebrow "Component", the name, and the lead paragraph. */
export function DocHeader({ name, children }: { name: string; children: ReactNode }): ReactElement;
// <p class="text-sm uppercase tracking-widest text-muted">Component</p>
// <h1 class="mt-3 text-4xl font-medium tracking-tight">{name}</h1>
// <p class="mt-4 max-w-xl text-lg leading-8 text-muted">{children}</p>

/** Props table: Prop, Type, Default, What it does. Names and defaults render in <C>. */
export function PropsTable({ rows }: { rows: { name: string; type: string; default?: string; children: ReactNode }[] }): ReactElement;

/** CSS variables table: Variable, Light, Dark, What it sets. Colour values get a 10px swatch before them. */
export function VarsTable({ rows }: { rows: { name: string; light: string; dark?: string; children: ReactNode }[] }): ReactElement;
// dark omitted → the cell shows "same".

/** The piece's blueprint drawing, large, with a caption. */
export function Blueprint({ slug, children }: { slug: Slug; children: ReactNode }): ReactElement;
// <figure class="mt-12"> <div class="blueprint-frame blueprint-frame-page"> <Drawing slug={slug} /> </div>
// <figcaption class="mt-3 max-w-xl text-sm leading-6 text-muted">{children}</figcaption></figure>
// (Named Blueprint, not Anatomy: the Anatomy piece's own page imports `Anatomy` from "anwyn/anatomy".)

/** One line crediting the photographers of the sample photos shown on a page. */
export function PhotoCredits({ files }: { files: SampleFile[] }): ReactElement;
// <p class="mt-16 text-sm leading-6 text-muted">: "Photo: " (one photographer) or "Photos: " (more), then the
// photographers of `files` in the order given, each once (p10 and p15 are both Paul Jarvis), joined with
// ", " and with " and " before the last, then " on Unsplash." Each name is an
// <a href={samples[file].url} class="underline underline-offset-2"> to the photo's Unsplash page (for a
// photographer with two photos on the page, the first file's url).
// Examples: "Photo: Paul Jarvis on Unsplash." / "Photos: Christian Joudrey and Paul Jarvis on Unsplash."

/** The page shell: <main class="mx-auto w-full max-w-[52rem] flex-1 px-6 pb-32 pt-16">. */
export function DocPage({ children }: { children: ReactNode }): ReactElement;
```

A swatch is a `<span>` 10 × 10px, radius 2px, `background: <value>`, `box-shadow: inset 0 0 0 1px rgb(0 0 0 / .12)`, shown when the value starts with `#`, `rgb` or `oklch`. (The docs app is not the library; colour literals are fine here.)

### 6.3 Registry: `apps/docs/app/_site/registry.ts`

```ts
export type Slug = "rose" | "pond" | "dust" | "develop" | "letter" | "holo-card" | "sundial" | "reading-line" | "lit-text" | "anatomy";

export const pieces: { slug: Slug; name: string; blurb: string }[] = [
  { slug: "rose", name: "Rose", blurb: "A rose drawn from one equation, in small squares. Drag to turn it, click to let it wither." },
  { slug: "pond", name: "Pond", blurb: "A photo under still water. Your pointer leaves ripples; a click drops a stone." },
  { slug: "dust", name: "Dust", blurb: "A picture made of small squares. Move over it and they blow aside like dust." },
  { slug: "develop", name: "Develop", blurb: "Instant photos on a table that develop as you reach them. Pick one up and toss it." },
  { slug: "letter", name: "Letter", blurb: "Your words in a letter folded in three and sealed with wax. It opens as you reach it." },
  { slug: "holo-card", name: "Holo card", blurb: "Holographic trading cards with your content on them, alone or as a hand you can hold up." },
  { slug: "sundial", name: "Sundial", blurb: "The real sun's shadow for any place on Earth, right now. Scrub through the day." },
  { slug: "reading-line", name: "Reading line", blurb: "Where you are in a long read: a glowing pixel rides a line past each section." },
  { slug: "lit-text", name: "Lit text", blurb: "Text that lights up word by word as you scroll past it." },
  { slug: "anatomy", name: "Anatomy", blurb: "Wrap any element and its real measurements are drawn over it: size, padding and gaps." },
];
```

### 6.3a Sample photos: `apps/docs/app/_site/samples.ts`

The sample photos are Unsplash photos (fetched through picsum.photos, whose ids are their file names). Unsplash's licence doesn't require credit, but we give it wherever a photo is shown.

```ts
export type SampleFile = "p10.jpg" | "p15.jpg" | "p28.jpg" | "p29.jpg" | "p1015.jpg" | "p1018.jpg" | "p1039.jpg" | "p1043.jpg" | "p1050.jpg";

/** Who took each sample photo, and its page on Unsplash. */
export const samples: Record<SampleFile, { photographer: string; url: string }> = {
  "p10.jpg": { photographer: "Paul Jarvis", url: "https://unsplash.com/photos/6J--NXulQCs" },
  "p15.jpg": { photographer: "Paul Jarvis", url: "https://unsplash.com/photos/NYDo21ssGao" },
  "p28.jpg": { photographer: "Jerry Adney", url: "https://unsplash.com/photos/_WiFMBRT7Aw" },
  "p29.jpg": { photographer: "Go Wild", url: "https://unsplash.com/photos/V0yAek6BgGk" },
  "p1015.jpg": { photographer: "Alexey Topolyanskiy", url: "https://unsplash.com/photos/-oWyJoSqBRM" },
  "p1018.jpg": { photographer: "Andrew Ridley", url: "https://unsplash.com/photos/Kt5hRENuotI" },
  "p1039.jpg": { photographer: "Andrew Coelho", url: "https://unsplash.com/photos/VB-w_3dnyvI" },
  "p1043.jpg": { photographer: "Christian Joudrey", url: "https://unsplash.com/photos/mWRR1xj95hg" },
  "p1050.jpg": { photographer: "Joseph Barrientos", url: "https://unsplash.com/photos/xcC5ozHk_N8" },
};
```

Every docs page that shows a sample photo ends with `<PhotoCredits files={[...]} />` listing the files it shows (each piece spec gives the list). Also write `apps/docs/public/samples/CREDITS.md`: one line per file, `p10.jpg: Paul Jarvis, https://unsplash.com/photos/6J--NXulQCs`, so the credit travels with the files.

### 6.4 Layout, home, stub pages, samples

- `apps/docs/app/layout.tsx`: the header nav becomes three links: "Components" (`/`), "Lab" (`/lab`, keep until the lab is deleted), "GitHub". Nothing else changes.
- `apps/docs/app/page.tsx`: keep the title, intro and install line. Replace the list with a gallery: `<ul class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">`, and widen only this section: wrap it in `<div class="mx-auto w-full max-w-[68rem] px-6">` (the intro keeps its 52rem column). Each item is a `<li>` containing a `<Link href={"/" + slug} class="blueprint-card group block rounded-xl border border-rule p-3 transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-4">`, inside it `<div class="blueprint-frame"><Drawing slug={slug} /></div>`, then `<div class="mt-3 px-1"><span class="font-medium">{name}</span><p class="mt-1 text-sm leading-6 text-muted">{blurb}</p></div>`. The `blueprint-card` class triggers the draw-in on hover and focus (see `blueprints.md` §3).
- Seven stub pages `apps/docs/app/<slug>/page.tsx` for dust, develop, pond, letter, sundial, lit-text, anatomy (for anatomy the last line reads "Being built." without the lab sentence; the lab has no sketch of it):

  ```tsx
  import type { Metadata } from "next";
  import { Blueprint, DocHeader, DocPage, p } from "../_site/doc";
  import { pieces } from "../_site/registry";

  const piece = pieces.find((x) => x.slug === "<slug>") ?? pieces[0];
  export const metadata: Metadata = { title: piece.name, description: piece.blurb };

  export default function Page() {
    return (
      <DocPage>
        <DocHeader name={piece.name}>{piece.blurb}</DocHeader>
        <Blueprint slug="<slug>">How it works.</Blueprint>
        <p className={p}>Being built. See the lab for a rough sketch.</p>
      </DocPage>
    );
  }
  ```
- Retrofit the three existing pages to import `Code`, `C`, `Table`, `h2`, `h3`, `p`, `DocPage`, `DocHeader` from `_site/doc` instead of defining them, with no visible change, and add `<Blueprint slug="...">` right after each hero demo with these captions: rose "The petals are one parametric surface, lit and sorted into a grid; each square is one cell.", holo card "Four layers over your content: sheen, face, foil and glare. The pointer sets the tilt and where the light falls.", reading line "Each heading's mark sits on one line; the pixel moves between marks as fast as you read between headings."
- Samples: copy `apps/docs/public/lab/*.jpg` to `apps/docs/public/samples/` (same file names), and write `_site/samples.ts` and `public/samples/CREDITS.md` (§6.3a). All nine are 900 × 1100 JPEGs. The lab keeps its own copies until it is deleted; until then, end the lab page (`apps/docs/app/lab/page.tsx`) with `<PhotoCredits files={["p1043.jpg", "p1015.jpg", "p1018.jpg", "p1039.jpg", "p10.jpg", "p29.jpg", "p1050.jpg"]} />` (the photos it shows).

### 6.5 Blueprint scaffolding (pre-wired here, drawn by the blueprint implementer)

Create:
- `apps/docs/app/_site/blueprint/blueprint.css`: the full drawing language from `blueprints.md` §2 and §3 (F1 writes it completely, it's small). Import it once from `apps/docs/app/layout.tsx` (`import "./_site/blueprint/blueprint.css";`).
- `apps/docs/app/_site/blueprint/kit.tsx`: the primitives from `blueprints.md` §4, written completely by F1.
- `apps/docs/app/_site/blueprint/<slug>.tsx` for all ten slugs: a stub drawing each, exporting `export function <Name>Blueprint(): ReactElement` (`RoseBlueprint`, `PondBlueprint`, `DustBlueprint`, `DevelopBlueprint`, `LetterBlueprint`, `HoloCardBlueprint`, `SundialBlueprint`, `ReadingLineBlueprint`, `LitTextBlueprint`, `AnatomyBlueprint`) that returns `<Sheet note="drawing to come"><Frame x={40} y={30} w={240} h={130} /></Sheet>`.
- `apps/docs/app/_site/blueprint/index.tsx` (`.tsx`: it renders JSX):

  ```tsx
  import type { ReactElement } from "react";
  import type { Slug } from "../registry";
  // ...imports of the ten
  export const drawings: Record<Slug, () => ReactElement> = { rose: RoseBlueprint, /* ... */ anatomy: AnatomyBlueprint };
  export function Drawing({ slug }: { slug: Slug }) { const D = drawings[slug]; return <D />; }
  ```

All of these are server components (no `"use client"`): the drawings are static SVG and the draw-in is pure CSS.

---

## 7. F1 done when

- `npm install` clean; `npm run typecheck`, `npm run lint`, `npm test`, `npm run build -w anwyn`, `npm run test:browser` all pass locally (Windows) with the stubs in place.
- `dist/` holds ten `.js`, ten `.d.ts`, nine `.css` (no rose CSS) and `_chunks/`; `check-dist` passes.
- `http://localhost:3000/` shows ten gallery cards (stub drawings), each linking to a page; the three old pages look as before plus a Blueprint figure; the lab page ends with its photo credits.
- `ci.yml` committed; a push to a branch with a PR shows it green.
- `LOG.md` gets a dated entry: what was added, the test commands, anything that differed from this brief.

---

## 8. F2: retrofit of the existing three

Each item is one change. Do them in order per piece; run that piece's tests after each group. Remove the `// TEMP until F2 retrofit` lint block (§3) when all three are done.

### 8.1 Reading line (`src/reading-line/`)

1. Move `ROSE` into `src/reading-line/colours.ts` (`export const ROSE = [...] as const;`), import it in `index.tsx`, and re-export it from `index.tsx` (`export { ROSE } from "./colours";`) so the public API is unchanged.
2. Props: `ReadingLineProps` extends `Omit<ComponentPropsWithRef<"nav">, "children">` in addition to its own fields. Spread `...rest` and the merged ref onto the `<nav>` (the rail). Document in JSDoc: "Root props go to the rail (`<nav>`); the narrow-screen bar is decorative and takes no props."
3. Stylesheet: move every variable default from `.anwyn-rl, .anwyn-rl-bar { ... }` and `.anwyn-rl { ... }` into `:where(.anwyn-rl, .anwyn-rl-bar) { ... }` and `:where(.anwyn-rl) { ... }`. Structural declarations stay on `.anwyn-rl`. Then in `apps/docs/app/globals.css` the override can drop its `body` prefix: change `body .anwyn-rl {` to `.anwyn-rl {` and update its comment ("Library defaults have zero specificity, so this always wins.").
4. Word count: recompute `words` inside `measure()` (which already runs on resize) instead of once per effect run.
5. Late content: in the first effect, after the initial scan, add a `MutationObserver` on the article (`{ childList: true, subtree: true, characterData: true }`) that re-runs the scan, debounced with a 200ms `setTimeout` (cleared on cleanup and on each new mutation). Only call `setSections` when the list of heading ids/texts actually changed (compare a joined `id|text` string).
6. Replace the private `cx` and `clamp` with `../internal/cx` and `../internal/math`.
7. Reduced motion: the `go()` handler keeps reading the media query at click time (correct as is).
8. Tests: `reading-line.ssr.test.tsx` (renders nothing on the server without throwing: `renderToString` returns `""`); `reading-line.dom.test.tsx`: an `<article>` with two h2s and one h3 → after `frames.step()` a `nav` named "Contents" with three links; a heading without an id gets `slug(text)`; clicking a link calls `window.scrollTo`; unmount → `assertClean()`.

### 8.2 Rose (`src/rose/`)

Module state check: the rose holds no per-instance state at module level. The grid buffers (`owner`, `petalAt`, `dryAt`, depth, light) were made per instance in commit b15d252, the commit that added the rose ("grid buffers are per rose, so several can share a page"). What is left at module level is constant data: numeric constants, the palette arrays, the light vectors `LIGHT` and `GLINT`, the `LEAVES` table, and the colour lookup tables `LUTS` (192 `rgb()` strings built by the pure `lut()` function when the module is imported). None of it is written after import, none of it reads a browser global, and it is the same on the server and in every browser, so it is allowed by CONVENTIONS §7.1 and needs no restructuring. Making `LUTS` lazy would be worse, not better: a lazily filled `let` cache is mutable module state, which CONVENTIONS §7.6 allows only in `src/internal/`. Building it costs well under a millisecond, once, and only when the rose entry is imported. Fixes:

1. Move `PALETTES` and `DRIED` to `src/rose/colours.ts` (exported, documented as the defaults, typed `readonly string[]`). `index.tsx` imports them.
2. Keep `LUTS` eager and make it read-only in the types, so nothing can write to it: `const LUTS: Readonly<Record<"light" | "dark" | "dried", readonly string[]>> = { light: lut(PALETTES.light), dark: lut(PALETTES.dark), dried: lut(DRIED) };` (`lut` takes `readonly string[]`). Type `LIGHT`, `GLINT` and `LEAVES` as readonly in the same way. No other change.
3. Props: `RoseProps` extends `Omit<ComponentPropsWithRef<"div">, "children">`; spread rest onto the wrapper; merge the ref; keep `aria-hidden` (it's decorative).
4. Palette validation: accept only entries matching `/^#[0-9a-f]{6}$/i`; if any fails, `warnOnce("rose-palette", "Rose palette colours must be #rrggbb; using the default.")` and use the default.
5. Reduced motion live: replace the `still` read inside the effect with `const still = useReducedMotion();` at the top of the component, and add `still` to the main effect's dependency array (the effect already rebuilds everything cleanly).
6. Loop: replace the hand-rolled `loop`/`start`/`stop` with `createLoop({ step, target: canvas })` where `step` calls `draw(now)` and returns `true` (the rose always turns while visible). Keep the time base: replace `T = (now - t0) / 1000` with an accumulated clock `clock += dt` advanced inside `step`, so time doesn't jump after the tab was hidden. Reduced motion keeps drawing once (no loop).
7. Sizing: replace the `ResizeObserver` block with `observeCanvasSize(canvas, ({ cssWidth, cssHeight }) => { cssW = cssWidth; cssH = cssHeight; ... })`; use the returned `dpr` in `draw` instead of reading `window.devicePixelRatio` every frame (store it in a variable).
8. Per-frame allocations: replace `const fill = starts.slice();` with a preallocated `const fillAt = new Uint32Array(SHADES * 2);` and `fillAt.set(starts);` each frame. Replace the per-frame `canvas.getBoundingClientRect()` with a cached rect refreshed on `pointerenter`/`pointermove` of the window listener (at most once per frame: set a `rectDirty` flag in `move` and the shared `subscribeScrollFrame`, re-measure at the start of `draw` only when dirty).
9. Global listeners only while visible: attach the window `pointermove`/`pointerup`/`pointercancel`/`blur` and `documentElement` `pointerleave` listeners when the canvas comes into view (inside the in-view callback) and remove them when it leaves, as well as on cleanup.
10. Cleanup: reset `canvas.style.cursor = ""` in the cleanup.
11. Replace private `clamp`, `lerp`, `TAU`, `ease` with imports from `../internal/math` (`ease` is `easeInOutCubic`).
12. Tests: as §4.4 (enable the first test).

### 8.3 Holo card (`src/holo-card/`)

1. **Uncancelled nested frames in `Held.close()`**: keep the ids in a ref (`const frameIds = useRef<number[]>([])`), push both ids, and add an unmount effect in `Held` that cancels them. Guard `done` with an `alive` ref so `onClose` never runs after unmount. Also keep the `Animation` returned by `flight(true)` in a ref and `cancel()` it on unmount.
2. **Uncleared timeout in `HoloHand.landed`**: keep the `setTimeout` id in a ref, clear it before setting a new one and on unmount.
3. **Layout read during render**: `Held` calls `getComputedStyle(hand)` while rendering. Move it into the existing `useLayoutEffect`: read the two variables and set them on the overlay element (`overlayRef.current.style.setProperty(...)`) before the flight starts. Render the overlay without the `carried` style.
4. **Scroll lock shift**: when locking, also set `root.style.scrollbarGutter = "stable"` if `getComputedStyle(root).scrollbarGutter` is `"auto"`; restore the previous inline value on unlock.
5. **Focus containment**: in `Held`, handle `keydown` Tab on the overlay: collect focusable elements inside the overlay (`a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])` plus the held card itself); if focus would leave, wrap to the first/last. Shift+Tab likewise.
6. **Props**: `HoloHandProps` extends `Omit<ComponentPropsWithRef<"div">, "children">`; spread rest and merge the ref with `handRef` via `useMergedRefs`. `HoloCardProps` and `HoloScreenProps` switch from `HTMLAttributes<HTMLDivElement>` to `ComponentPropsWithRef<"div">` (ref reaches the root).
7. **Pointer writes**: `HoloCard.move` writes five custom properties per pointermove. Coalesce: store the latest event values in a ref and write them in one rAF (cancel on leave and unmount).
8. **Colours in CSS**: introduce variables for every literal colour outside a variable: `--anwyn-hc-rim-hi: rgba(255, 255, 255, 0.35)`, `--anwyn-hc-rim-lo: rgba(255, 255, 255, 0.06)`, `--anwyn-hc-rim-end: rgba(255, 255, 255, 0.08)` (the `::after` edge), `--anwyn-hc-glare: rgba(255, 255, 255, 0.55)`, `--anwyn-hc-glare-soft: rgba(255, 255, 255, 0.12)`, `--anwyn-hc-glyph: #fff4e6`, `--anwyn-hc-glyph-glow: rgba(255, 224, 176, 0.65)`, `--anwyn-hh-hint: rgba(255, 255, 255, 0.6)`. Use them in place of the literals. Wrap all `--anwyn-hc-*` defaults in `:where(.anwyn-hc) { }` and `--anwyn-hh-*` defaults in `:where(.anwyn-hh) { }` (structural rules stay on `.anwyn-hc` / `.anwyn-hh`; the pointer variables `--anwyn-hc-mx/my/rx/ry/o` also move into the `:where` block since they're defaults). `.anwyn-hc-screen`'s `--anwyn-hc-art` and `--anwyn-hc-grid` defaults move to `:where(.anwyn-hc-screen)`.
9. **Theme**: the holo card is a physical object (a dark foil card) and keeps one look in both schemes. Add that sentence to its docs page under Styling (CONVENTIONS §4.6).
10. Replace the private `cx` with `../internal/cx`.
11. Tests: `holo-card.ssr.test.tsx` (card, screen and a two-card hand render on the server; hand has `role="group"` named "Cards"); `holo-card.dom.test.tsx`: Enter on a slot opens a dialog named after the card's label with focus inside; Escape closes it (step frames; the `animate` stub resolves) and focus returns to the slot; Tab inside the dialog stays inside; unmount while closing → `assertClean()` (this is the nested-rAF bug's regression test).
