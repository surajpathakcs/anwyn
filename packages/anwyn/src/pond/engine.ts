/**
 * The running pond: waits for the picture, starts WebGL, and wires the water to the loop, the pointer and
 * the ambient drops.
 */

import { observeCanvasSize } from "../internal/canvas";
import { warnOnce } from "../internal/dev";
import { whenImageReady } from "../internal/image";
import { observeInView } from "../internal/in-view";
import { createLoop, type Loop } from "../internal/loop";
import { createAmbient } from "./ambient";
import { createPondGL } from "./gl";
import { createPointerInput } from "./input";
import { createSurface } from "./surface";
import type { Control, Run } from "./types";

const noop = (): void => {};

/** Starts the water on a mounted root. Returns the cleanup. */
export function runPond(o: Run): () => void {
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
    let inView = false;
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

    const surface = createSurface({
      root,
      canvas,
      img,
      still,
      fx: o.fx,
      fy: o.fy,
      strength: o.strength,
      setState: (state) => o.setState(state),
      pg,
      isDone: () => done,
      onFallback: fallbackNow,
      wake: () => loop?.wake(),
    });

    // Ambient drops: only while running, visible, awake and wanted.
    const ambient = createAmbient(
      () =>
        !done && !still && inView && !document.hidden && o.ambient.current && !surface.isLost() && surface.hasWater(),
      () => {
        const W = surface.width();
        const H = surface.height();
        surface.dropPx(W * (0.075 + 0.85 * Math.random()), H * (0.075 + 0.85 * Math.random()), 4, 90);
      },
    );
    const { sync, disarm } = ambient;

    const stone = (x: number, y: number): void => surface.dropPx(x, y, 16, 380);
    const control: Control = {
      refresh(colours) {
        if (colours) surface.readLook();
        surface.present();
      },
      sync,
      stone() {
        if (!still) stone(surface.width() / 2, surface.height() / 2);
      },
      ...createPointerInput({ root, content, still, hasWater: surface.hasWater, dropPx: surface.dropPx, stone }),
    };
    o.control.current = control;

    surface.readLook();
    if (!still) {
      loop = createLoop({ target: root, step: surface.step });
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
      surface.cancelTexture();
    });

    const onLost = (e: Event): void => {
      e.preventDefault();
      surface.lose();
      disarm();
    };
    const onRestored = (): void => {
      if (!surface.restore()) {
        fallbackNow();
        return;
      }
      sync();
      loop?.wake();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    cleanups.push(() => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    });
    cleanups.push(observeCanvasSize(canvas, surface.onSize));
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
