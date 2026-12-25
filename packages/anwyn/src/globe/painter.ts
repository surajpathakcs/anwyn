/** Puts one world on its canvas: a copy of what WebGL drew, or one painted pixel by pixel where there's no WebGL. */
import { observeCanvasSize } from "../internal/canvas";
import { clamp, easeInOutCubic } from "../internal/math";
import { smallMap } from "./photo";
import { paintPlain } from "./plain";
import type { Axes, Vec } from "./sphere";
import { joinStage } from "./stage";
import { ACROSS } from "./still";

/** Pixels across without WebGL, once it rests. While it moves, as many as can be painted in the ms there are. */
const PLAIN = 320;
const LEAST = 64;
const BUDGET = 9;
/** Seconds it has to rest before it's painted finely: a hand on it only pauses. */
const REST = 0.15;
/** Seconds the sharp photographs take to come up. */
const SHARPEN = 0.9;
/** Seconds for the clouds to go round the world, while it's being drawn. */
const ROUND = 2400;

export interface Painter {
  /** Fetches the sharp photographs, unless it has them. */
  load(): void;
  /** `moved`: the view isn't the one it was. True while there's more to come by itself. */
  draw(view: Axes, sun: Vec | null, moved: boolean, dt: number): boolean;
  /** The world's radius on the page, in px: 0 before it's known. */
  radius(): number;
  dispose(): void;
}

export interface Canvases {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  calm: boolean;
}

export function createPainter({ stage, canvas, calm }: Canvases, wake: () => void): Painter {
  const shared = joinStage(wake);
  const paper = canvas.getContext("2d");
  let size = { width: 0, height: 0, css: 0 };
  let fit = 1;
  let slow = 0;
  let sharp = 0;
  let drift = 0;

  /** What's painted plainly now and how large, how large it can be while it moves, and for how long it has rested. */
  let plain = "";
  let across = 0;
  let small = 128;
  let rested = Infinity;

  let unwatch = (): void => undefined;
  const watch = (): void => {
    unwatch();
    unwatch = observeCanvasSize(
      canvas,
      ({ width, height, cssWidth }) => {
        size = { width, height, css: cssWidth };
        across = 0;
        wake();
      },
      { maxDpr: 2 * fit, maxPixels: 2_600_000 * fit * fit },
    );
  };
  watch();

  const setSize = (width: number, height: number): void => {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  };
  /** True until it's painted finely. */
  const drawPlain = (view: Axes, sun: Vec | null, moved: boolean, dt: number): boolean => {
    if (!paper) return false;
    const map = shared.map() ?? smallMap();
    rested = moved ? 0 : rested + dt;
    const wanted = moved || (across < PLAIN && rested < REST) ? small : PLAIN;
    // Points moved by less than can be seen aren't worth painting again.
    const look = `${view[2].map((n) => n.toFixed(4)).join()}|${sun?.map((n) => n.toFixed(4)).join() ?? ""}|${String(map.width)}`;
    if (look !== plain || wanted > across) {
      const from = performance.now();
      plain = look;
      across = wanted;
      setSize(across, across);
      const picture = paper.createImageData(across, across);
      paintPlain(picture.data, across, (across / 2) * ACROSS, view, sun, map, 3);
      paper.putImageData(picture, 0, 0);
      const took = performance.now() - from;
      // Only when it's well off, so that it isn't another size in each frame.
      if (across === small && (took > BUDGET * 1.4 || took < BUDGET * 0.6))
        small = Math.round(clamp(small * Math.sqrt(BUDGET / Math.max(took, 0.5)), LEAST, PLAIN));
    }
    stage.dataset.anwynPlain = "";
    return across < PLAIN;
  };

  return {
    load: shared.load,
    draw(view, sun, moved, dt) {
      const { width, height } = size;
      const radius = (width / 2) * ACROSS;
      const there = shared.photos === "there";
      sharp = !there ? 0 : calm ? 1 : Math.min(1, sharp + dt / SHARPEN);
      const drawn = shared.draw(width, height, radius, { view, sun, sharp: easeInOutCubic(sharp), drift });
      let more = drawn === "wait";
      if (drawn && drawn !== "wait") {
        setSize(width, height);
        paper?.clearRect(0, 0, width, height);
        paper?.drawImage(drawn, 0, drawn.height - height, width, height, 0, 0, width, height);
        delete stage.dataset.anwynPlain;
        more = shared.photos === "coming" || (shared.photos === "there" && sharp < 1);
        if (moved) drift = (drift + dt / ROUND) % 1;
        // Twenty slow frames together, and it's drawn a little less finely from then on.
        slow = moved && !more && dt > 0.03 ? slow + 1 : 0;
        if (slow > 20 && fit > 0.55) {
          slow = 0;
          fit *= 0.75;
          watch();
        }
      } else if (!drawn) more = drawPlain(view, sun, moved, dt);
      stage.dataset.anwynState = drawn === "wait" ? "loading" : drawn ? "ready" : "still";
      stage.toggleAttribute("data-anwyn-sharp", drawn ? sharp === 1 : shared.map() !== null);
      return more;
    },
    radius: () => (size.css / 2) * ACROSS,
    dispose() {
      unwatch();
      shared.leave();
      delete stage.dataset.anwynState;
      delete stage.dataset.anwynPlain;
      delete stage.dataset.anwynSharp;
    },
  };
}
