"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { type CanvasSize, observeCanvasSize } from "../internal/canvas";
import { readCssColours, readCssNumber } from "../internal/colour";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { coverCrop, drawCrop, whenImageReady } from "../internal/image";
import { observeInView } from "../internal/in-view";
import { createFixedStep, createLoop, type Loop } from "../internal/loop";
import { clamp } from "../internal/math";
import { type Theme, useColorScheme, useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { createPondGL } from "./gl";
import { cellSize, createWater, drop, encodeSlopes, gridSize, settle, stepWater, type Water } from "./water";

export interface PondBaseProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onError"> {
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

/** A picture under still water. */
export interface PondImageProps extends PondBaseProps {
  /** The picture under the water. Cross-origin images need CORS (see `crossOrigin`). */
  src: string;
  /** Describes the picture for screen readers. Use "" only if it's purely decorative. */
  alt: string;
  /** As on <img>. */
  srcSet?: string;
  /** As on <img>. */
  sizes?: string;
  /** Intrinsic width in px, as on <img>. With `height`, reserves the space before it loads. */
  width?: number;
  /** Intrinsic height in px, as on <img>. */
  height?: number;
  /** As on <img>. Needed for images from another origin, which must also be served with CORS. */
  crossOrigin?: "anonymous" | "use-credentials";
  /** Default "lazy". */
  loading?: "lazy" | "eager";
  /** Which part stays in view when cropped to fit, [x, y] from 0 to 1. Default [0.5, 0.5]. */
  focus?: readonly [number, number];
  children?: never;
}

/** Any content under still water. */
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

type PondState = "loading" | "ready" | "still" | "fallback" | "error";

interface Loose extends PondBaseProps {
  src?: string;
  alt?: string;
  srcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
  crossOrigin?: "anonymous" | "use-credentials";
  loading?: "lazy" | "eager";
  focus?: readonly [number, number];
  children?: ReactNode;
}

/** What the running water offers to the component's handlers. */
interface Control {
  refresh(colours: boolean): void;
  sync(): void;
  stone(): void;
  move(e: PointerEvent): void;
  down(e: PointerEvent): void;
  up(e: PointerEvent): void;
  leave(): void;
}

interface Run {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  img: HTMLImageElement | null;
  content: HTMLElement | null;
  still: boolean;
  fx: number;
  fy: number;
  strength: RefObject<number>;
  ambient: RefObject<boolean>;
  control: RefObject<Control | null>;
  setState(state: PondState): void;
}

const COLOURS = ["--anwyn-pond-tint", "--anwyn-pond-glint", "--anwyn-pond-shade"] as const;
const INTERACTIVE = "a, button, input, select, textarea, label, [contenteditable]";
const noop = (): void => {};

/** Starts the water on a mounted root. Returns the cleanup. */
function runPond(o: Run): () => void {
  const { root, canvas, img, content, still } = o;
  const contentMode = !img;
  const ac = new window.AbortController(); // the window's own, which jsdom accepts as an event listener signal
  let stopped = false;
  let teardown = noop;

  const fail = (state: "fallback" | "error"): void => {
    canvas.style.visibility = "hidden";
    o.setState(state);
  };

  const begin = (): (() => void) => {
    const made = createPondGL(canvas, !contentMode);
    if ("error" in made) {
      if (made.error === "shader") warnOnce("pond-gl", "Pond couldn't start WebGL; showing the still picture.");
      fail("fallback");
      return noop;
    }
    const pg = made.gl;
    canvas.style.visibility = "hidden";
    const cleanups: (() => void)[] = [];
    const fixed = createFixedStep();
    let water: Water | null = null;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let textureBuilt = false;
    let textureTimer = 0;
    let firstDrawn = false;
    let lost = false;
    let inView = false;
    let ambientTimer = 0;
    let loop: Loop | null = null;
    let done = false;

    const shutdown = (): void => {
      if (done) return;
      done = true;
      for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]();
      cleanups.length = 0;
      pg.dispose();
      o.control.current = null;
    };
    const fallbackNow = (): void => {
      shutdown();
      fail("fallback");
    };

    const ready = (): boolean => contentMode || textureBuilt;
    const draw = (): void => {
      if (!water) return;
      const k = clamp(o.strength.current, 0, 2) * 18;
      pg.setRefract(k / W, k / H);
      // A CSS x lies at cell x / cell + 1 (past the border cell), whose texel centre is at (i + 0.5) / gw.
      const { cell, gw, gh } = water;
      pg.setGrid(W / cell / gw, H / cell / gh, 1.5 / gw, 1.5 / gh);
      pg.draw();
    };
    const present = (): void => {
      if (!water || !ready() || lost) return;
      encodeSlopes(water);
      pg.upload(water.slopes);
      draw();
      if (!firstDrawn) {
        firstDrawn = true;
        canvas.style.visibility = "";
        o.setState(still ? "still" : "ready");
      }
    };

    const readLook = (): void => {
      const c = readCssColours(root, COLOURS);
      if (!c) return;
      pg.setLook({
        tint: [c[0] / 255, c[1] / 255, c[2] / 255],
        tintAmount: clamp(readCssNumber(root, "--anwyn-pond-tint-amount", 0.06), 0, 1),
        glint: [c[4] / 255, c[5] / 255, c[6] / 255],
        glintAmount: clamp(readCssNumber(root, "--anwyn-pond-glint-amount", 0.5), 0, 1),
        shade: [c[8] / 255, c[9] / 255, c[10] / 255],
        shadeAmount: clamp(readCssNumber(root, "--anwyn-pond-shade-amount", 0.35), 0, 1),
      });
    };

    const buildTexture = (): void => {
      textureTimer = 0;
      if (!img || !water || done) return;
      const crop = coverCrop(img.naturalWidth || W, img.naturalHeight || H, W, H, o.fx, o.fy);
      let tw = W * dpr;
      let th = H * dpr;
      const biggest = Math.max(tw, th);
      if (biggest > 2048) {
        tw *= 2048 / biggest;
        th *= 2048 / biggest;
      }
      const source = drawCrop(img, crop, tw, th);
      if (!source) {
        fallbackNow();
        return;
      }
      const accepted = pg.setImage(source);
      source.width = 0;
      source.height = 0;
      if (!accepted) {
        warnOnce("pond-cors", 'Pond can\'t read this image\'s pixels. Serve it with CORS and pass crossOrigin="anonymous".');
        fallbackNow();
        return;
      }
      textureBuilt = true;
      present();
      loop?.wake();
    };

    // The water in dimensions of cells, for a position or size in CSS px.
    const dropPx = (x: number, y: number, radius: number, depth: number): void => {
      if (!water) return;
      drop(water, x / water.cell + 1, y / water.cell + 1, radius / water.cell, depth);
      loop?.wake();
    };

    const stillRing = (): void => {
      if (!water) return;
      drop(water, (0.62 * W) / water.cell + 1, (0.42 * H) / water.cell + 1, 16 / water.cell, 380);
      for (let i = 0; i < 70; i++) stepWater(water);
    };

    const onSize = (s: CanvasSize): void => {
      if (s.cssWidth < 1 || s.cssHeight < 1) return;
      W = s.cssWidth;
      H = s.cssHeight;
      dpr = s.dpr;
      pg.viewport(s.width, s.height);
      const cell = cellSize(W, H);
      const g = gridSize(W, H, cell);
      if (water?.cell !== cell || water.gw !== g.gw || water.gh !== g.gh) {
        water = createWater(W, H);
        pg.allocSurface(water.gw, water.gh);
        if (still) stillRing();
      }
      if (img) {
        if (!textureBuilt) buildTexture();
        else {
          clearTimeout(textureTimer);
          textureTimer = window.setTimeout(buildTexture, 150);
        }
      }
      present();
    };

    const stepOnce = (): void => {
      if (water) settle(water, stepWater(water));
    };
    const step = (dt: number): boolean => {
      if (!water || !ready() || lost) return false;
      if (fixed.advance(dt, stepOnce) > 0) present();
      return !water.calm;
    };

    // Ambient drops: only while visible, awake and wanted.
    const canAmbient = (): boolean => !still && inView && !document.hidden && o.ambient.current && !lost && water !== null;
    const disarm = (): void => {
      clearTimeout(ambientTimer);
      ambientTimer = 0;
    };
    const arm = (): void => {
      if (ambientTimer || !canAmbient()) return;
      ambientTimer = window.setTimeout(fire, 1600 + 2600 * Math.random());
    };
    function fire(): void {
      ambientTimer = 0;
      if (!canAmbient()) return;
      dropPx(W * (0.075 + 0.85 * Math.random()), H * (0.075 + 0.85 * Math.random()), 4, 90);
      arm();
    }
    const sync = (): void => {
      if (canAmbient()) arm();
      else disarm();
    };

    // Pointer.
    let lastX = 0;
    let lastY = 0;
    let lastT = -1;
    let downX = 0;
    let downY = 0;
    let downT = -1;
    const stone = (x: number, y: number): void => dropPx(x, y, 16, 380);
    const control: Control = {
      refresh(colours) {
        if (colours) readLook();
        present();
      },
      sync,
      stone() {
        if (!still) stone(W / 2, H / 2);
      },
      move(e) {
        if (still || !water) return;
        const r = root.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        if (lastT < 0) {
          lastX = x;
          lastY = y;
          lastT = e.timeStamp;
          return;
        }
        const dx = x - lastX;
        const dy = y - lastY;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) return;
        const v = dist / Math.max(0.25, (e.timeStamp - lastT) / (1000 / 60));
        const depth = Math.min(60, 12 + 3 * v);
        const n = Math.min(24, Math.floor(dist / 6));
        for (let k = 1; k <= n; k++) dropPx(lastX + (dx / dist) * 6 * k, lastY + (dy / dist) * 6 * k, 6, depth);
        if (dist / 6 > n + 18) {
          lastX = x;
          lastY = y;
        } else {
          lastX += (dx / dist) * 6 * n;
          lastY += (dy / dist) * 6 * n;
        }
        lastT = e.timeStamp;
      },
      down(e) {
        if (still || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
        downX = e.clientX;
        downY = e.clientY;
        downT = e.timeStamp;
      },
      up(e) {
        if (still || downT < 0) return;
        const tap = Math.hypot(e.clientX - downX, e.clientY - downY) <= 8 && e.timeStamp - downT <= 400;
        downT = -1;
        if (e.pointerType !== "mouse") lastT = -1;
        if (!tap) return;
        if (content && e.target instanceof Element) {
          const hit = e.target.closest(INTERACTIVE);
          if (hit && content.contains(hit)) return; // let links and controls work
        }
        const r = root.getBoundingClientRect();
        stone(e.clientX - r.left, e.clientY - r.top);
      },
      leave() {
        lastT = -1;
        downT = -1;
      },
    };
    o.control.current = control;

    readLook();
    if (!still) {
      loop = createLoop({ target: root, step });
      cleanups.push(() => loop?.dispose());
      cleanups.push(
        observeInView(
          root,
          (v) => {
            inView = v;
            sync();
          },
          { rootMargin: "100px" },
        ),
      );
      document.addEventListener("visibilitychange", sync);
      cleanups.push(() => document.removeEventListener("visibilitychange", sync));
    }
    cleanups.push(() => {
      disarm();
      clearTimeout(textureTimer);
    });

    const onLost = (e: Event): void => {
      e.preventDefault();
      lost = true;
      pg.lose();
      disarm();
    };
    const onRestored = (): void => {
      lost = false;
      if (!pg.restore()) {
        fallbackNow();
        return;
      }
      readLook();
      pg.viewport(canvas.width, canvas.height);
      textureBuilt = false;
      if (img) buildTexture();
      else present();
      sync();
      loop?.wake();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    cleanups.push(() => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    });
    cleanups.push(observeCanvasSize(canvas, onSize));
    return shutdown;
  };

  o.setState("loading");
  if (img) {
    whenImageReady(img, ac.signal).then(
      () => {
        if (!stopped) teardown = begin();
      },
      () => {
        if (!stopped) fail("error");
      },
    );
  } else {
    teardown = begin();
  }
  return () => {
    stopped = true;
    ac.abort();
    teardown();
    o.control.current = null;
    canvas.style.visibility = "";
  };
}

/**
 * A picture (or any content) under still water. A pointer drawn across it leaves a wake of ripples that
 * bend the picture and catch the light; a click drops a stone.
 */
export function Pond(props: PondProps): ReactElement {
  const loose: Loose = props;
  const {
    ambient = true,
    touch = "scroll",
    strength = 1,
    theme = "auto",
    stoneLabel = "Drop a stone",
    src,
    alt,
    srcSet,
    sizes,
    width,
    height,
    crossOrigin,
    loading = "lazy",
    focus,
    children,
    className,
    style,
    ref,
    onPointerMove,
    onPointerDown,
    onPointerUp,
    onPointerLeave,
    onPointerCancel,
    ...rest
  } = loose;
  const contentMode = src === undefined;
  const fx = clamp(focus?.[0] ?? 0.5, 0, 1);
  const fy = clamp(focus?.[1] ?? 0.5, 0, 1);
  const [state, setState] = useState<PondState>("loading");
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<Control | null>(null);
  const setRoot = useMergedRefs(ref, rootRef);
  const still = useReducedMotion();
  const scheme = useColorScheme(theme);
  const strengthRef = useLatest(clamp(Number.isFinite(strength) ? strength : 1, 0, 2));
  const ambientRef = useLatest(ambient);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    return runPond({
      root,
      canvas,
      img: contentMode ? null : imgRef.current,
      content: contentRef.current,
      still,
      fx,
      fy,
      strength: strengthRef,
      ambient: ambientRef,
      control: controlRef,
      setState,
    });
  }, [src, contentMode, still, fx, fy, strengthRef, ambientRef]);
  useEffect(() => controlRef.current?.refresh(true), [scheme]);
  useEffect(() => controlRef.current?.refresh(false), [strength]);
  useEffect(() => controlRef.current?.sync(), [ambient]);

  const rootStyle = { "--anwyn-pond-focus": `${fx * 100}% ${fy * 100}%`, ...style } as CSSProperties;
  const showButton = !still && state !== "fallback" && state !== "error";

  return (
    <div
      {...rest}
      ref={setRoot}
      className={cx("anwyn-pond", className)}
      style={rootStyle}
      data-anwyn-theme={theme}
      data-anwyn-state={state}
      data-anwyn-touch={touch}
      onPointerMove={(e: ReactPointerEvent<HTMLDivElement>) => {
        onPointerMove?.(e);
        if (!e.defaultPrevented) controlRef.current?.move(e.nativeEvent);
      }}
      onPointerDown={(e: ReactPointerEvent<HTMLDivElement>) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) controlRef.current?.down(e.nativeEvent);
      }}
      onPointerUp={(e: ReactPointerEvent<HTMLDivElement>) => {
        onPointerUp?.(e);
        if (!e.defaultPrevented) controlRef.current?.up(e.nativeEvent);
      }}
      onPointerLeave={(e: ReactPointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(e);
        if (!e.defaultPrevented) controlRef.current?.leave();
      }}
      onPointerCancel={(e: ReactPointerEvent<HTMLDivElement>) => {
        onPointerCancel?.(e);
        if (!e.defaultPrevented) controlRef.current?.leave();
      }}
    >
      {contentMode ? (
        <div ref={contentRef} className="anwyn-pond-content">
          {children}
        </div>
      ) : (
        <img
          ref={imgRef}
          className="anwyn-pond-img"
          src={src}
          alt={alt}
          srcSet={srcSet}
          sizes={sizes}
          width={width}
          height={height}
          crossOrigin={crossOrigin}
          loading={loading}
          decoding="async"
          draggable={false}
        />
      )}
      {/* Keyed by mode: a canvas keeps its first context's attributes (opaque for a picture, transparent over content). */}
      <canvas key={contentMode ? "content" : "image"} ref={canvasRef} className="anwyn-pond-canvas" aria-hidden="true" />
      {showButton && (
        <button type="button" className="anwyn-pond-hit" style={srOnly} onClick={() => controlRef.current?.stone()}>
          {stoneLabel}
        </button>
      )}
    </div>
  );
}
