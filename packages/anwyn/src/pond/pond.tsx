"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
} from "react";
import { cx } from "../internal/cx";
import { useColorScheme, useReducedMotion } from "../internal/media";
import { clamp } from "../internal/math";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { runPond } from "./engine";
import type { Control, Loose, PondProps, PondState } from "./types";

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
      <canvas
        key={contentMode ? "content" : "image"}
        ref={canvasRef}
        className="anwyn-pond-canvas"
        aria-hidden="true"
      />
      {showButton && (
        <button type="button" className="anwyn-pond-hit" style={srOnly} onClick={() => controlRef.current?.stone()}>
          {stoneLabel}
        </button>
      )}
    </div>
  );
}
