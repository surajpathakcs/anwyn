/**
 * The water on screen: its size and grid, the picture under it, the palette, and drawing. Holds the one
 * simulation and hands it to the GL side.
 */

import type { CanvasSize } from "../internal/canvas";
import { readCssColours, readCssNumber } from "../internal/colour";
import { warnOnce } from "../internal/dev";
import { coverCrop, drawCrop } from "../internal/image";
import { createFixedStep } from "../internal/loop";
import { clamp } from "../internal/math";
import type { PondGL } from "./gl";
import type { Run } from "./types";
import { cellSize, createWater, drop, encodeSlopes, gridSize, settle, stepWater, type Water } from "./water";

const COLOURS = ["--anwyn-pond-tint", "--anwyn-pond-glint", "--anwyn-pond-shade"] as const;

export interface SurfaceOptions extends Pick<
  Run,
  "root" | "canvas" | "img" | "still" | "fx" | "fy" | "strength" | "setState"
> {
  pg: PondGL;
  /** True once the run has shut down. */
  isDone: () => boolean;
  onFallback: () => void;
  /** Wakes the frame loop. */
  wake: () => void;
}

export function createSurface({
  root,
  canvas,
  img,
  still,
  fx,
  fy,
  strength,
  setState,
  pg,
  isDone,
  onFallback,
  wake,
}: SurfaceOptions) {
  const contentMode = !img;
  const fixed = createFixedStep();
  let water: Water | null = null;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let textureBuilt = false;
  let textureTimer = 0;
  let firstDrawn = false;
  let lost = false;

  const ready = (): boolean => contentMode || textureBuilt;
  const draw = (): void => {
    if (!water) return;
    const k = clamp(strength.current, 0, 2) * 18;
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
      setState(still ? "still" : "ready");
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
    if (!img || !water || isDone()) return;
    const crop = coverCrop(img.naturalWidth || W, img.naturalHeight || H, W, H, fx, fy);
    let tw = W * dpr;
    let th = H * dpr;
    const biggest = Math.max(tw, th);
    if (biggest > 2048) {
      tw *= 2048 / biggest;
      th *= 2048 / biggest;
    }
    const source = drawCrop(img, crop, tw, th);
    if (!source) {
      onFallback();
      return;
    }
    const accepted = pg.setImage(source);
    source.width = 0;
    source.height = 0;
    if (!accepted) {
      warnOnce(
        "pond-cors",
        "Pond can't read this image's pixels. Serve it with CORS and pass crossOrigin=\"anonymous\".",
      );
      onFallback();
      return;
    }
    textureBuilt = true;
    present();
    wake();
  };

  // The water in dimensions of cells, for a position or size in CSS px.
  const dropPx = (x: number, y: number, radius: number, depth: number): void => {
    if (!water) return;
    drop(water, x / water.cell + 1, y / water.cell + 1, radius / water.cell, depth);
    wake();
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

  const cancelTexture = (): void => {
    clearTimeout(textureTimer);
  };
  const lose = (): void => {
    lost = true;
    pg.lose();
  };
  /** Rebuilds what a lost context took with it. False if it can't. */
  const restore = (): boolean => {
    lost = false;
    if (!pg.restore()) return false;
    readLook();
    pg.viewport(canvas.width, canvas.height);
    textureBuilt = false;
    if (img) buildTexture();
    else present();
    return true;
  };

  return {
    present,
    readLook,
    onSize,
    step,
    dropPx,
    cancelTexture,
    lose,
    restore,
    width: (): number => W,
    height: (): number => H,
    hasWater: (): boolean => water !== null,
    isLost: (): boolean => lost,
  };
}
