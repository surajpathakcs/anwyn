/** Who paints the world: WebGL once it's ready, and the still picture until then, or for good without it. */
import { observeCanvasSize } from "../internal/canvas";
import { readCssColours } from "../internal/colour";
import { COLOURS, prepareGlobeGL, type GlobeGL, type Paints } from "./paint-gl";
import type { Axes, Vec } from "./sphere";
import { moveStill } from "./still";

/** The world is this share of its box across; the rest is for its air and the routes over its edge. */
const ACROSS = 1 / 1.12;

export interface Painter {
  /** `moved`: the view isn't the one it was. True while WebGL is still getting ready. */
  draw(view: Axes, sun: Vec | null, moved: boolean, dt: number): boolean;
  /** Reads the colours again. */
  colours(): void;
  /** The world's radius on the page, in px: 0 before it's known. */
  radius(): number;
  dispose(): void;
}

const readPaints = (host: HTMLElement): Paints => {
  const names = COLOURS.map((name) => `--anwyn-globe-${name}`);
  const bytes = readCssColours(host, names);
  return names.map((_, i) => [0, 1, 2].map((c) => (bytes?.[i * 4 + c] ?? 128) / 255) as unknown as Vec);
};

export function createPainter(
  { stage, canvas, still }: { stage: HTMLElement; canvas: HTMLCanvasElement; still: SVGSVGElement },
  wake: () => void,
): Painter {
  /** Undefined until it's first wanted, null when there's none to be had. */
  let getting: (() => GlobeGL | null | undefined) | null | undefined;
  let gl: GlobeGL | null = null;
  let size = { width: 0, height: 0, css: 0 };
  let sharp = 1;
  let slow = 0;
  let stillFor = "";

  let unwatch = (): void => undefined;
  const watch = (): void => {
    unwatch();
    unwatch = observeCanvasSize(
      canvas,
      ({ width, height, cssWidth }) => {
        size = { width, height, css: cssWidth };
        wake();
      },
      { maxDpr: 2 * sharp, maxPixels: 2_600_000 * sharp * sharp },
    );
  };
  watch();

  const lost = (event: Event): void => {
    event.preventDefault();
    gl = null;
    getting = null;
    wake();
  };
  const restored = (): void => {
    getting = undefined;
    wake();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);

  return {
    draw(view, sun, moved, dt) {
      if (!gl && getting === undefined)
        getting = prepareGlobeGL(canvas, size.width > 700 ? 2048 : 1024, readPaints(canvas));
      if (!gl && getting) {
        const got = getting();
        if (got !== undefined) {
          gl = got;
          getting = null;
        }
      }
      if (gl) {
        gl.draw(size.width, size.height, (size.width / 2) * ACROSS, view, sun);
        // Twenty slow frames together, and it's drawn a little less sharp from then on.
        slow = moved && dt > 0.03 ? slow + 1 : 0;
        if (slow > 20 && sharp > 0.55) {
          slow = 0;
          sharp *= 0.75;
          watch();
        }
      } else if (moved || !getting) {
        // Points moved by less than can be seen aren't worth writing again.
        const key = `${view[2].join()}|${sun?.join() ?? ""}`;
        if (key !== stillFor) moveStill(still, view, sun);
        stillFor = key;
      }
      stage.dataset.anwynState = gl ? "ready" : getting ? "loading" : "still";
      return !gl && Boolean(getting);
    },
    colours() {
      gl?.colours(readPaints(canvas));
      // One that's still getting ready has the old ones.
      if (!gl && getting) getting = undefined;
      wake();
    },
    radius: () => (size.css / 2) * ACROSS,
    dispose() {
      unwatch();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      gl?.dispose();
      gl = null;
      delete stage.dataset.anwynState;
    },
  };
}
