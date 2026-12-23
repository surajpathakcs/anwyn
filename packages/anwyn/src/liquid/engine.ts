// The running hero: keeps the picture up to date, and moves the sheet with the pointer.
import { observeCanvasSize } from "../internal/canvas";
import { warnOnce } from "../internal/dev";
import { observeInView } from "../internal/in-view";
import { createFixedStep, createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { createPainter } from "./gl";
import { drawPicture } from "./picture";
import { createSheet, flow, press, pull, type Sheet } from "./sheet";

/** How long the greeting takes, in seconds. */
const GREETING = 1.5;

export interface Liquefied {
  /** Draws the hero again, after its words, colours or picture have changed. */
  refresh: () => void;
  stop: () => void;
}

interface Parts {
  root: HTMLElement;
  heading: HTMLElement;
  canvas: HTMLCanvasElement;
  image: HTMLImageElement | null;
  /** Read each frame, so it can change without starting again. */
  strength: { readonly current: number };
}

/** Starts it. Null where it can't be done, and then the hero stays as the browser draws it. */
export function liquefy({ root, heading, canvas, image, strength }: Parts): Liquefied | null {
  const painter = createPainter(canvas);
  if (!painter) return null;
  const events = new window.AbortController();
  const { signal } = events;
  const steps = createFixedStep(120, 6);
  let sheet: Sheet | null = null;
  let scale = 1;
  let greeting = -1; // seconds into it, or -1

  const paint = (): void => {
    if (sheet) painter.draw(sheet, root.clientWidth, root.clientHeight, clamp(strength.current, 0, 2));
  };
  const refresh = (): void => {
    if (!sheet || signal.aborted) return;
    const picture = drawPicture(root, heading, image, scale);
    if (!picture) return;
    if (painter.setPicture(picture)) {
      paint();
      root.setAttribute("data-liquid", ""); // from here the canvas is what's seen
    } else {
      warnOnce("liquid-cors", "Liquid can't read this picture's pixels. Serve it from your own site, or with CORS.");
      stop();
    }
  };

  let moving = false;
  const advance = (dt: number): void => {
    if (!sheet) return;
    if (greeting >= 0) {
      // Once, a hand passes over the words, to show what they're made of.
      const t = greeting / GREETING;
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = heading;
      const speed = (offsetWidth / GREETING) * Math.sin(Math.PI * t) * 0.55;
      const y = offsetTop + offsetHeight * (0.5 + 0.2 * Math.sin(t * 6));
      pull(sheet, offsetLeft + offsetWidth * t, y, speed, speed * 0.35 * Math.cos(t * 6), 0.12);
      greeting = t < 1 ? greeting + dt : -1;
    }
    moving = flow(sheet, dt) || greeting >= 0;
  };
  const loop = createLoop({
    target: root,
    step(dt) {
      if (!sheet) return false;
      steps.advance(dt, advance);
      paint();
      return moving;
    },
  });
  const wake = (): void => {
    moving = true;
    loop.wake();
  };

  let last: { x: number; y: number; at: number } | null = null;
  const place = (event: PointerEvent): { x: number; y: number } => {
    const box = root.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const onMove = (event: PointerEvent): void => {
    const { x, y } = place(event);
    const before = last;
    last = { x, y, at: event.timeStamp };
    if (!sheet || !before) return;
    greeting = -1;
    const time = Math.max(4, event.timeStamp - before.at) / 1000;
    // In short strides, so a fast hand leaves one long smear instead of a row of dents.
    const strides = Math.min(12, Math.ceil(Math.hypot(x - before.x, y - before.y) / 40));
    const vx = clamp((x - before.x) / time, -2200, 2200);
    const vy = clamp((y - before.y) / time, -2200, 2200);
    for (let i = 1; i <= strides; i++) {
      const t = i / strides;
      pull(sheet, before.x + (x - before.x) * t, before.y + (y - before.y) * t, vx, vy, 0.34);
    }
    wake();
  };
  root.addEventListener("pointermove", onMove, { signal });
  root.addEventListener("pointerleave", () => (last = null), { signal });
  root.addEventListener(
    "pointerdown",
    (event) => {
      if (!sheet) return;
      const { x, y } = place(event);
      press(sheet, x, y, 900);
      wake();
    },
    { signal },
  );
  canvas.addEventListener("webglcontextlost", () => stop(), { signal });

  const unsize = observeCanvasSize(canvas, ({ cssWidth, cssHeight, dpr }) => {
    if (!cssWidth || !cssHeight) return;
    sheet = createSheet(cssWidth, cssHeight);
    scale = dpr;
    refresh();
  });
  const unwatch = observeInView(
    root,
    (inView) => {
      if (!inView || signal.aborted) return;
      unwatch();
      greeting = 0;
      wake();
    },
    { rootMargin: "-20%" },
  );
  image?.addEventListener("load", refresh, { signal });

  function stop(): void {
    if (signal.aborted) return;
    events.abort();
    loop.dispose();
    unsize();
    unwatch();
    painter?.dispose();
    root.removeAttribute("data-liquid");
  }
  return { refresh, stop };
}
