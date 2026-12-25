/**
 * The one WebGL canvas that every Globe on the page is drawn on, one after the other, each then copied to a canvas of
 * its own. However many there are, the browser is asked for one context, and the photographs are there once.
 */
import { prepareGlobeGL, type GlobeGL, type Look } from "./paint-gl";
import { flatten, loadPhotos, PHOTOS, type GroundMap, type Photos } from "./photo";

/** Ms the context is kept after the last Globe has gone: another often comes right after. */
const LINGER = 1000;

export interface Stage {
  /** Fetches the sharp photographs, unless they're here. */
  load: () => void;
  /** Draws a world and gives the canvas it's on, at the bottom left. "wait" while it's being built, null if it can't. */
  draw(width: number, height: number, radius: number, look: Look): HTMLCanvasElement | "wait" | null;
  /** The photographs: still to come, on their way to the graphics card, or there. */
  readonly photos: "none" | "coming" | "there";
  /** The sharp photographs for a world that's painted without WebGL. Null until there are any. */
  map(): GroundMap | null;
  leave(): void;
}

const users = new Set<() => void>();
let closing = 0;
let canvas: HTMLCanvasElement | null = null;
/** Undefined until it's first wanted, null when there's none to be had. */
let getting: (() => GlobeGL | null | undefined) | null | undefined;
let gl: GlobeGL | null = null;
let fetching = false;
let photos: Photos | null = null;
/** How many of them are on the graphics card, and when the last one went. */
let taken = 0;
let takenAt: unknown;
let map: GroundMap | null = null;

const wakeAll = (): void => {
  for (const wake of users) wake();
};
const letPhotosGo = (): void => {
  if (photos) for (const name of PHOTOS) photos[name].close();
  photos = null;
};

function load(): void {
  if (fetching || photos || taken === PHOTOS.length || (map && !gl && getting === null)) return;
  fetching = true;
  loadPhotos().then(
    (got) => {
      fetching = false;
      photos = got;
      if (users.size) wakeAll();
      else letPhotosGo();
    },
    // The small one stays. It's asked for again when a world next comes near the view.
    () => (fetching = false),
  );
}

function lost(event: Event): void {
  event.preventDefault();
  gl = getting = null;
  taken = 0;
  load();
  wakeAll();
}
function restored(): void {
  getting = undefined;
  load();
  wakeAll();
}

function draw(width: number, height: number, radius: number, look: Look): HTMLCanvasElement | "wait" | null {
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
  }
  if (getting === undefined) getting = prepareGlobeGL(canvas);
  if (getting) {
    const got = getting();
    if (got === undefined) return "wait";
    gl = got;
    getting = null;
  }
  if (!gl) return null;
  // One photograph a frame, however many worlds are drawn in it, so that none of them is late.
  const frame = document.timeline.currentTime;
  if (photos && frame !== takenAt) {
    takenAt = frame;
    const name = PHOTOS[taken++];
    gl.photo(name, photos[name]);
    if (taken === PHOTOS.length) letPhotosGo();
  }
  // Only ever larger: a new size costs more than the drawing.
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  gl.draw(width, height, radius, look);
  return canvas;
}

function close(): void {
  letPhotosGo();
  canvas?.removeEventListener("webglcontextlost", lost);
  canvas?.removeEventListener("webglcontextrestored", restored);
  // Everything on the graphics card goes with it. A canvas that's only dropped holds on to it until it's collected.
  canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  canvas = gl = map = null;
  getting = undefined;
  taken = 0;
}

/** Joins the page's one drawing. `wake` is called when it has to be drawn again. */
export function joinStage(wake: () => void): Stage {
  clearTimeout(closing);
  users.add(wake);
  return {
    load,
    draw,
    get photos() {
      return taken === PHOTOS.length ? "there" : photos ? "coming" : "none";
    },
    map() {
      if (photos) {
        map = flatten(photos);
        letPhotosGo();
      }
      return map;
    },
    leave() {
      users.delete(wake);
      if (users.size) return;
      if (gl || getting) closing = window.setTimeout(close, LINGER);
      else close();
    },
  };
}
