/** Who paints the world: WebGL when there is one, and a plain canvas when there isn't. */
import { observeCanvasSize } from "../internal/canvas";
import { easeInOutCubic } from "../internal/math";
import { prepareGlobeGL, type GlobeGL } from "./paint-gl";
import { flatten, loadPhotos, PHOTOS, smallMap, type GroundMap, type Photos } from "./photo";
import { paintPlain } from "./plain";
import type { Axes, Vec } from "./sphere";
import { ACROSS } from "./still";

/** Pixels across, without WebGL: as many as can be painted one by one while it turns. */
const PLAIN = 320;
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
  /** The one that's painted without WebGL: a canvas that had it can't be used for anything else. */
  plain: HTMLCanvasElement;
  calm: boolean;
}

export function createPainter({ stage, canvas, plain, calm }: Canvases, wake: () => void): Painter {
  /** Undefined until it's first wanted, null when there's none to be had. */
  let getting: (() => GlobeGL | null | undefined) | null | undefined;
  let gl: GlobeGL | null = null;
  let size = { width: 0, height: 0, css: 0 };
  let fit = 1;
  let slow = 0;

  let photos: Photos | null = null;
  let loading: "no" | "now" | "done" = "no";
  let taken = 0;
  let sharp = 0;
  let drift = 0;
  let gone = false;

  let map: GroundMap | null = null;
  let ctx: CanvasRenderingContext2D | null | undefined;
  let plainFor = "";

  const letPhotosGo = (): void => {
    if (photos) for (const name of PHOTOS) photos[name].close();
    photos = null;
  };
  const load = (): void => {
    if (loading !== "no") return;
    loading = "now";
    loadPhotos().then(
      (got) => {
        photos = got;
        loading = "done";
        if (gone) letPhotosGo();
        else wake();
      },
      // The small one stays. It's asked for again when the world next comes near the view.
      () => (loading = "no"),
    );
  };

  let unwatch = (): void => undefined;
  const watch = (): void => {
    unwatch();
    unwatch = observeCanvasSize(
      canvas,
      ({ width, height, cssWidth }) => {
        size = { width, height, css: cssWidth };
        wake();
      },
      { maxDpr: 2 * fit, maxPixels: 2_600_000 * fit * fit },
    );
  };
  watch();

  const lost = (event: Event): void => {
    event.preventDefault();
    gl = null;
    getting = null;
    sharp = taken = 0;
    // They've been let go once they were on the graphics card.
    if (loading === "done" && !photos && !map) {
      loading = "no";
      load();
    }
    wake();
  };
  const restored = (): void => {
    getting = undefined;
    if (loading === "done" && !photos) {
      loading = "no";
      load();
    }
    wake();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);

  /** One photograph a frame, so that none of them is late; then they come up. True until they're there. */
  const sharpen = (world: GlobeGL, dt: number): boolean => {
    if (photos) {
      const name = PHOTOS[taken++];
      world.photo(name, photos[name]);
      if (taken === PHOTOS.length) letPhotosGo();
      return true;
    }
    if (taken < PHOTOS.length || sharp === 1) return false;
    sharp = calm ? 1 : Math.min(1, sharp + dt / SHARPEN);
    return sharp < 1;
  };
  const drawPlain = (view: Axes, sun: Vec | null): void => {
    if (photos) {
      map = flatten(photos);
      letPhotosGo();
      plainFor = "";
    }
    // Points moved by less than can be seen aren't worth painting again.
    const key = `${view[2].map((n) => n.toFixed(4)).join()}|${sun?.map((n) => n.toFixed(4)).join() ?? ""}`;
    if (key === plainFor) return;
    plainFor = key;
    plain.width = plain.height = PLAIN;
    ctx ??= plain.getContext("2d");
    if (!ctx) return;
    const picture = ctx.createImageData(PLAIN, PLAIN);
    paintPlain(picture.data, PLAIN, (PLAIN / 2) * ACROSS, view, sun, map ?? smallMap());
    ctx.putImageData(picture, 0, 0);
    stage.dataset.anwynPlain = "";
  };

  return {
    load,
    draw(view, sun, moved, dt) {
      if (!gl && getting === undefined) getting = prepareGlobeGL(canvas);
      if (!gl && getting) {
        const got = getting();
        if (got !== undefined) {
          gl = got;
          getting = null;
        }
      }
      let more = false;
      if (gl) {
        more = sharpen(gl, dt);
        if (moved) drift = (drift + dt / ROUND) % 1;
        const radius = (size.width / 2) * ACROSS;
        gl.draw(size.width, size.height, radius, { view, sun, sharp: easeInOutCubic(sharp), drift });
        // Twenty slow frames together, and it's drawn a little less finely from then on.
        slow = moved && !more && dt > 0.03 ? slow + 1 : 0;
        if (slow > 20 && fit > 0.55) {
          slow = 0;
          fit *= 0.75;
          watch();
        }
      } else if (!getting) drawPlain(view, sun);
      stage.dataset.anwynState = gl ? "ready" : getting ? "loading" : "still";
      stage.toggleAttribute("data-anwyn-sharp", gl ? sharp === 1 : map !== null);
      return more || (!gl && Boolean(getting));
    },
    radius: () => (size.css / 2) * ACROSS,
    dispose() {
      gone = true;
      unwatch();
      letPhotosGo();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      gl?.dispose();
      gl = null;
      delete stage.dataset.anwynState;
      delete stage.dataset.anwynPlain;
      delete stage.dataset.anwynSharp;
    },
  };
}
