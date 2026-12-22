"use client";

import { useCallback, useEffect, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type MouseEvent } from "react";
import { observeCanvasSize, type CanvasSize } from "../internal/canvas";
import { readCssNumber } from "../internal/colour";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { coverCrop, sampleGrid, whenImageReady } from "../internal/image";
import { observeInView } from "../internal/in-view";
import { createFixedStep, createLoop, type Loop } from "../internal/loop";
import { clamp, mulberry32 } from "../internal/math";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { computeGrid, createField, createPointer, drawFrame, drawFull, gather, scatter, stepField, type Field } from "./field";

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

type DustState = "loading" | "ready" | "still" | "fallback" | "error";

const finite = (v: number | undefined, fallback: number): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);

/** A picture made of small squares that blow aside like dust when you move across them. */
export function Dust({
  src,
  alt,
  srcSet,
  sizes,
  width,
  height,
  crossOrigin,
  loading = "lazy",
  cell = 6,
  gap = 1,
  focus,
  touch = "scroll",
  gatherOnEnter = true,
  scatterLabel = "Scatter the picture",
  onScatter,
  className,
  style,
  ref,
  ...rest
}: DustProps) {
  const [state, setState] = useState<DustState>("loading");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scatterRef = useRef<((clientX: number, clientY: number, keyboard: boolean) => void) | null>(null);
  const srcSeen = useRef(src);
  const mergedRef = useMergedRefs(ref, rootRef);
  const onScatterRef = useLatest(onScatter);
  const still = useReducedMotion();

  const cellPx = clamp(finite(cell, 6), 3, 24);
  const gapPx = clamp(finite(gap, 1), 0, cellPx / 2);
  const focusX = clamp(finite(focus?.[0], 0.5), 0, 1);
  const focusY = clamp(finite(focus?.[1], 0.5), 0, 1);

  useEffect(() => {
    const root = rootRef.current;
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!root || !img || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setState("fallback");
      return;
    }
    if (srcSeen.current !== src) {
      srcSeen.current = src;
      setState("loading");
    }

    const abort = new AbortController();
    const random = mulberry32((Math.random() * 4294967296) >>> 0);
    const pointer = createPointer();
    const fixed = createFixedStep();
    let field: Field | null = null;
    let image: ImageData | null = null;
    let loop: Loop | null = null;
    let any = true;
    let stopSize = (): void => {};
    let stopView = (): void => {};
    let listening = false;
    let blurOn = false;
    let seen = false;
    let gathered = false;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let hasLast = false;

    const stepOnce = (h: number): void => {
      if (field) any = stepField(field, h, pointer);
    };
    const upload = (): void => {
      const f = field;
      if (f && image) ctx.putImageData(image, 0, 0, f.region[0], f.region[1], f.region[2], f.region[3]);
    };
    const frame = (dt: number): boolean => {
      const f = field;
      if (!f) return false;
      fixed.advance(dt, stepOnce);
      if (drawFrame(f)) upload();
      return any || pointer.active;
    };
    const wake = (): void => {
      any = true;
      loop?.wake();
    };
    const tryGather = (): void => {
      if (field && seen && !gathered && gatherOnEnter && !still) {
        gathered = true;
        gather(field, field.scale, random);
        wake();
      }
    };

    const toPicture = (clientX: number, clientY: number): [number, number] => {
      const rect = root.getBoundingClientRect();
      return [clientX - rect.left, clientY - rect.top];
    };
    function onLeave(): void {
      pointer.active = false;
      hasLast = false;
      if (blurOn) {
        window.removeEventListener("blur", onLeave);
        blurOn = false;
      }
    }
    const onMove = (e: PointerEvent): void => {
      if (!field) return;
      const [x, y] = toPicture(e.clientX, e.clientY);
      if (hasLast && e.timeStamp > lastT) {
        const dt = (e.timeStamp - lastT) / 1000;
        pointer.vx = clamp(pointer.vx * 0.5 + ((x - lastX) / dt) * 0.5, -3000, 3000);
        pointer.vy = clamp(pointer.vy * 0.5 + ((y - lastY) / dt) * 0.5, -3000, 3000);
      }
      hasLast = true;
      lastX = x;
      lastY = y;
      lastT = e.timeStamp;
      pointer.x = x;
      pointer.y = y;
      if (!pointer.active) {
        pointer.active = true;
        if (!blurOn) {
          window.addEventListener("blur", onLeave);
          blurOn = true;
        }
      }
      wake();
    };
    const listen = (): void => {
      if (listening) return;
      listening = true;
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("pointercancel", onLeave);
    };

    scatterRef.current = (clientX, clientY, keyboard) => {
      const f = field;
      if (!f) return;
      let x = (f.cols * f.cellW) / 2;
      let y = (f.rows * f.cellH) / 2;
      if (!keyboard) [x, y] = toPicture(clientX, clientY);
      scatter(f, x, y, f.scale, random);
      wake();
    };

    const stopAll = (): void => {
      loop?.dispose();
      loop = null;
      field = null;
      image = null;
    };
    const rebuild = (size: CanvasSize): void => {
      const spill = readCssNumber(root, "--anwyn-dust-spill", 64);
      const W = size.cssWidth - 2 * spill;
      const H = size.cssHeight - 2 * spill;
      if (W < 1 || H < 1 || size.width < 1 || size.height < 1) {
        stopAll();
        return;
      }
      const grid = computeGrid(W, H, cellPx);
      const colours = sampleGrid(img, coverCrop(img.naturalWidth, img.naturalHeight, W, H, focusX, focusY), grid.cols, grid.rows, 4);
      if (!colours) {
        warnOnce(
          "dust-cors",
          "Dust couldn't read the image's pixels. Serve it with CORS and pass crossOrigin=\"anonymous\", or host it on the same origin. Showing the plain image.",
        );
        stopAll();
        setState("fallback");
        return;
      }
      image = ctx.createImageData(size.width, size.height);
      field = createField(grid, W, H, spill, size.dpr, gapPx, colours, image, random);
      fixed.reset();
      if (still) {
        drawFull(field);
        upload();
        setState("still");
        return;
      }
      setState("ready");
      loop ??= createLoop({ step: frame, target: root });
      listen();
      tryGather();
      drawFull(field);
      upload();
      if (any) loop.wake();
    };

    void (async () => {
      try {
        await whenImageReady(img, abort.signal);
      } catch {
        if (!abort.signal.aborted) setState("error");
        return;
      }
      if (abort.signal.aborted) return;
      if (!still) {
        stopView = observeInView(
          root,
          (inView) => {
            if (!inView || seen) return;
            seen = true;
            tryGather();
          },
          // Early, while only a sliver shows: the resting picture gives way to the cloud before most of it is seen.
          { threshold: 0.1 },
        );
      }
      stopSize = observeCanvasSize(canvas, rebuild);
    })();

    return () => {
      abort.abort();
      scatterRef.current = null;
      stopSize();
      stopView();
      stopAll();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointercancel", onLeave);
      if (blurOn) window.removeEventListener("blur", onLeave);
    };
  }, [src, cellPx, gapPx, focusX, focusY, gatherOnEnter, still]);

  const onClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      scatterRef.current?.(e.clientX, e.clientY, e.detail === 0);
      onScatterRef.current?.();
    },
    [onScatterRef],
  );

  return (
    <div
      {...rest}
      ref={mergedRef}
      className={cx("anwyn-dust", className)}
      data-anwyn-state={state}
      data-anwyn-touch={touch}
      style={{ "--anwyn-dust-focus": `${focusX * 100}% ${focusY * 100}%`, ...style } as CSSProperties}
    >
      <img
        ref={imgRef}
        className="anwyn-dust-img"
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
      <canvas ref={canvasRef} className="anwyn-dust-canvas" aria-hidden="true" />
      {state === "ready" ? <button type="button" className="anwyn-dust-hit" aria-label={scatterLabel} onClick={onClick} /> : null}
    </div>
  );
}
