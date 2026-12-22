// The running rose: it sizes and draws the canvas, lives its life and follows the pointer.
import { observeCanvasSize } from "../internal/canvas";
import { observeInView } from "../internal/in-view";
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { createPieces, loosen, paintPieces } from "./falling";
import { createInput } from "./input";
import { BUD, createLife } from "./life";
import { coast, createOrbit, lean } from "./orbit";
import { PETALS } from "./petals";
import { COLS, grid, ROWS } from "./raster";
import { render, scene, type Pose, type Scene } from "./scene";
import { createSquares, groupByShade, moveSquares, paintSquares } from "./squares";

export interface RoseEngineOptions {
  /** Reduced motion: one still frame, drawn when it's needed, and no loop. */
  still: boolean;
  /** The colour scheme in use, read every frame. */
  theme: () => "light" | "dark";
  /** The gradient for the fresh rose, shadow to highlight, read every frame. */
  colours: () => readonly string[];
}

export interface RoseHandle {
  /** Draws again after the theme or colours change; only the still rose needs telling. */
  redraw: () => void;
  dispose: () => void;
}

/** Starts a rose on a canvas, or returns null if there's no 2D context. */
export function createRose(canvas: HTMLCanvasElement, { still, theme, colours }: RoseEngineOptions): RoseHandle | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const N = COLS * ROWS;
  const g = grid();
  const { owner, petalAt } = g;
  const depth = new Float32Array(N);
  const light = new Float32Array(N);
  const squares = createSquares();
  const { keyOf } = squares;
  const piece = createPieces();
  const gone = new Uint8Array(PETALS);
  const fallAt = new Float32Array(PETALS).fill(-1);
  const life = createLife(gone, fallAt, still);
  const orbit = createOrbit();

  let rose: Scene | null = null;
  let cssW = 0;
  let cssH = 0;
  let visible = false;
  let dpr = 1;
  // The rose's own clock, in seconds. It starts a little before zero, so the bloom waits a moment, and only
  // advances while frames run, so it doesn't jump after the tab was hidden.
  let clock = -0.3;
  let rectLeft = 0;
  let rectTop = 0;
  let rectW = 0;
  let rectH = 0;
  let rectDirty = true;
  let posed = -Infinity;
  let current: Pose = BUD;

  const input = createInput(canvas, orbit, {
    still,
    onMove: () => {
      rectDirty = true;
    },
    onClick: () => {
      if (rose) life.wither(clock);
    },
  });
  const { pointer, press } = input;

  const draw = (now: number, dt: number) => {
    if (!rose || !cssW) return;
    const T = still ? 60 : clock;
    const k = Math.min(2.5, dt * 60);
    if (rectDirty) {
      const rect = canvas.getBoundingClientRect();
      rectLeft = rect.left;
      rectTop = rect.top;
      rectW = rect.width;
      rectH = rect.height;
      rectDirty = false;
    }
    const mx = pointer.x - rectLeft;
    const my = pointer.y - rectTop;
    const near = pointer.active && !still && !press.dragging;

    // The rose leans toward the pointer, wherever it is on the page.
    const tx = near ? clamp((mx / rectW - 0.5) * 2, -1, 1) : 0;
    const ty = near ? clamp((my / rectH - 0.5) * 2, -1, 1) : 0;
    lean(orbit, tx, ty, k);
    if (press.id < 0) coast(orbit, k);
    // Geometry at ~30fps; the squares themselves move every frame.
    if (still || now - posed > 32) {
      current = life.pose(T);
      render(
        rose,
        g,
        depth,
        light,
        current,
        orbit.turn + orbit.leanX,
        clamp(orbit.tilt + orbit.leanY, -0.4, 1.4),
        gone,
      );
      posed = now;
    }

    pointer.vx *= 0.85;
    pointer.vy *= 0.85;
    const cell = cssW / COLS;
    // The deepest shadows fall away into the dark; on paper they stay, as the heart of the rose.
    const floor = theme() === "dark" ? 0.1 : 0.03;
    moveSquares(squares, g, light, cell, k, near, mx, my, pointer.vx, pointer.vy, floor, current.brown, current.wilt);

    // Petals whose time has come let go.
    for (let p = 0; p < PETALS; p++) {
      if (fallAt[p] < 0 || T < fallAt[p] || gone[p]) continue;
      gone[p] = 1;
      loosen(piece, p, T, cell, cssW, owner, petalAt, keyOf);
      posed = -Infinity; // redraw the head without it next frame
    }

    groupByShade(squares);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    const size = cell * 0.8;
    const fresh = colours();
    paintSquares(ctx, squares, T, cell, size, fresh);
    paintPieces(ctx, piece, T, size, fresh);
    ctx.globalAlpha = 1;
  };

  const loop = createLoop({
    target: canvas,
    step: (dt, now) => {
      clock += dt;
      draw(now, dt);
      return cssW > 0;
    },
  });
  const start = () => {
    if (!visible || !cssW) return;
    rose ??= scene();
    if (still) draw(performance.now(), 1 / 60);
    else loop.wake();
  };
  const redraw = () => {
    if (still && visible) draw(performance.now(), 1 / 60);
  };

  const stopSizing = observeCanvasSize(canvas, (size) => {
    cssW = size.cssWidth;
    cssH = size.cssHeight;
    dpr = size.dpr;
    rectDirty = true;
    start();
  });
  const stopView = observeInView(
    canvas,
    (inView) => {
      visible = inView;
      if (inView) {
        input.attach();
        start();
      } else input.detach();
    },
    { rootMargin: "100px" },
  );

  const dispose = () => {
    loop.dispose();
    input.dispose();
    stopSizing();
    stopView();
  };

  return { redraw, dispose };
}
