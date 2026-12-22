"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { cx } from "../internal/cx";
import { clamp } from "../internal/math";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { createDust, type DustEngine } from "./engine";
import type { DustProps, DustState } from "./types";

const finite = (v: number | undefined, fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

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
  const scatterRef = useRef<DustEngine["scatterAt"] | null>(null);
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

    const dust = createDust({ root, img, canvas, ctx, cellPx, gapPx, focusX, focusY, gatherOnEnter, still, setState });
    scatterRef.current = dust.scatterAt;

    return () => {
      scatterRef.current = null;
      dust.dispose();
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
      {state === "ready" ? (
        <button type="button" className="anwyn-dust-hit" aria-label={scatterLabel} onClick={onClick} />
      ) : null}
    </div>
  );
}
