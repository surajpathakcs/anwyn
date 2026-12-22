"use client";

import { useEffect, useMemo, useRef } from "react";
import { warnOnce } from "../internal/dev";
import { useColorScheme, useReducedMotion } from "../internal/media";
import { lut, LUTS } from "./colours";
import { createRose } from "./engine";
import { COLS, ROWS } from "./raster";
import type { RoseProps } from "./types";

/*
 * A rose drawn from one equation, shown as a grid of small squares.
 *
 * The petals are the well-known parametric rose: a spiral of 3.6 petals per turn,
 * each opening wider the further out it sits. Every frame the surface is lit,
 * depth-sorted into the grid and coloured through a gradient; the deepest shadows are
 * left empty. It grows in and blooms from a bud when it comes into view, turns slowly
 * and leans toward the pointer; squares near the pointer blow off like dust and drift
 * back. Dragging turns it like a 3D model. A click withers it: it dries from the edges
 * in, the petal rims curl, the head hangs, and the petals let go one by one, fluttering
 * down and crumbling as they fall; the stem bends and the leaves hang and curl. Then a
 * new bud rises and blooms.
 */

const FADE = "linear-gradient(to bottom, black 78%, transparent)"; // the stem trails off
const HEX = /^#[0-9a-f]{6}$/i;

/** A rose drawn from one equation, in small squares. Drag it to turn it; click it and it withers and grows back. Decorative: hidden from screen readers. */
export function Rose({ theme = "auto", touch = "scroll", palette, className, style, ref, ...rest }: RoseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Light on the server, then the visitor's own setting once it's in the browser.
  const mode = useColorScheme(theme);
  const still = useReducedMotion();
  const colours = palette && palette.length >= 2 ? palette.join(",") : "";
  const fresh = useMemo(() => {
    if (!colours) return LUTS[mode];
    const stops = colours.split(",");
    if (stops.every((c) => HEX.test(c))) return lut(stops);
    warnOnce("rose-palette", "Rose palette colours must be #rrggbb; using the default.");
    return LUTS[mode];
  }, [colours, mode]);
  const themeRef = useRef(mode);
  const freshRef = useRef(fresh);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    themeRef.current = mode;
    freshRef.current = fresh;
    redrawRef.current();
  }, [mode, fresh]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rose = createRose(canvas, { still, theme: () => themeRef.current, colours: () => freshRef.current });
    if (!rose) return;
    redrawRef.current = rose.redraw;
    return () => {
      redrawRef.current = () => {};
      rose.dispose();
    };
  }, [still]);

  return (
    <div
      {...rest}
      ref={ref}
      className={className}
      style={{ position: "relative", aspectRatio: `${COLS} / ${ROWS}`, ...style }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          inset: 0,
          display: "block",
          width: "100%",
          height: "100%",
          // "scroll" leaves vertical swipes to the page; "turn" keeps every swipe on the rose.
          touchAction: touch === "turn" ? "none" : "pan-y",
          maskImage: FADE,
          WebkitMaskImage: FADE,
        }}
      />
    </div>
  );
}
