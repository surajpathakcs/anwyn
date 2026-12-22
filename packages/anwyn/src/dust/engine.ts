/**
 * The running picture: samples it into a field, follows the pointer, gathers it in on first view, and
 * draws each frame to the canvas.
 */

import { observeCanvasSize, type CanvasSize } from "../internal/canvas";
import { readCssNumber } from "../internal/colour";
import { warnOnce } from "../internal/dev";
import { coverCrop, sampleGrid, whenImageReady } from "../internal/image";
import { observeInView } from "../internal/in-view";
import { createFixedStep, createLoop, type Loop } from "../internal/loop";
import { clamp, mulberry32 } from "../internal/math";
import {
  computeGrid,
  createField,
  createPointer,
  drawFrame,
  drawFull,
  gather,
  scatter,
  stepField,
  type Field,
} from "./field";
import type { DustState } from "./types";

export interface DustOptions {
  root: HTMLElement;
  img: HTMLImageElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cellPx: number;
  gapPx: number;
  focusX: number;
  focusY: number;
  gatherOnEnter: boolean;
  still: boolean;
  setState: (state: DustState) => void;
}

export interface DustEngine {
  /** Blows the picture apart from a viewport point, or from its middle for the keyboard. */
  scatterAt: (clientX: number, clientY: number, keyboard: boolean) => void;
  dispose(): void;
}

export function createDust({
  root,
  img,
  canvas,
  ctx,
  cellPx,
  gapPx,
  focusX,
  focusY,
  gatherOnEnter,
  still,
  setState,
}: DustOptions): DustEngine {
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

  const scatterAt: DustEngine["scatterAt"] = (clientX, clientY, keyboard) => {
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
    const colours = sampleGrid(
      img,
      coverCrop(img.naturalWidth, img.naturalHeight, W, H, focusX, focusY),
      grid.cols,
      grid.rows,
      4,
    );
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

  const dispose = (): void => {
    abort.abort();
    stopSize();
    stopView();
    stopAll();
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerleave", onLeave);
    root.removeEventListener("pointercancel", onLeave);
    if (blurOn) window.removeEventListener("blur", onLeave);
  };
  return { scatterAt, dispose };
}
