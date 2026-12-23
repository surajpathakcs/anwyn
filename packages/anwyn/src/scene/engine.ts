import { readCssColours } from "../internal/colour";
import { warnOnce } from "../internal/dev";
import { sampleGrid, whenImageReady } from "../internal/image";
import { observeInView } from "../internal/in-view";
import { createLoop } from "../internal/loop";
import { clamp, invLerp, lerp, smoothstep } from "../internal/math";
import { subscribeScrollFrame } from "../internal/scroll";
import { addRows, averageOf, type Rows } from "./average";
import { sliceUp, type Slices } from "./slices";
import { planStops, restLeft, tourAt } from "./tour";
import type { SceneRoom, SceneState } from "./types";

const WAKE = 2.6;
const SLEEP = 1.1;
/** A layer that can't be seen at all isn't prepared until it can be, and that stops the wake. So never quite. */
const UNSEEN = 0.012;
const COVERED = 0.998;
/** The first wake waits for this many frames on time, in seconds each, but not for longer than this. */
const STEADY = 20;
const ON_TIME = 0.024;
const PATIENCE = 4;
/** A visitor's own scrolling moves the page while the scene crosses this much of the window. */
const CROSSING = [0.2, 0.8] as const;
/** What a screen gives off when nothing says. */
const SOFT_WHITE = 0.75;

export interface EngineOptions {
  room: SceneRoom;
  /** The screen in the page's own pixels. */
  width: number;
  height: number;
  scroll: "auto" | "page" | "none";
  stops: readonly number[] | undefined;
  /** Whether a colour was given for the light. */
  lit: boolean;
  still: boolean;
  /** On, off, or waiting to come into view. */
  awake: boolean | undefined;
  onState: (state: SceneState) => void;
  /** It has come into view and can wake. */
  onReady: () => void;
  /** Whether there is more page than screen. */
  onTall: (tall: boolean) => void;
}

export interface Engine {
  setAwake(awake: boolean): void;
  setPlaying(playing: boolean): void;
  dispose(): void;
}

/** Everything that moves in a scene: waking, scrolling, and the light in the room. */
export function createEngine(root: HTMLElement, options: EngineOptions): Engine {
  const { room, width, height, scroll, stops: wanted, still, onState, onReady, onTall } = options;
  const part = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`.anwyn-scene-${name}`);
  const space = part("space");
  const page = part("page");
  const cover = part("cover");
  const back = part("back");
  const dim = part("dim");
  const mirror = part("mirror");
  const glows = [...root.querySelectorAll<HTMLElement>(".anwyn-scene-glow")];
  const shot = root.querySelector<HTMLImageElement>(".anwyn-scene-shot");
  const [dark, bright] = room.brightness ?? [1, 1];
  const [mirrorAsleep, mirrorAwake] = room.reflection ?? [0.3, 0.06];
  const power = clamp(room.power ?? 1);
  const abort = new AbortController();
  const light = new Float32Array(3).fill(SOFT_WHITE);

  // Without motion there is no waking, so it is awake unless told otherwise.
  let awake = options.awake ?? (still ? true : undefined);
  /** 0 asleep to 1 awake. */
  let on = awake ? 1 : 0;
  let drawnOn = -1;
  let drawnY = -1;
  let loaded = false;
  let near = false;
  let waited = 0;
  let steady = 0;
  let playing = true;
  let toured = 0;
  let rest: ReturnType<typeof setTimeout> | undefined;
  let state: SceneState = "loading";
  let slices: Slices | null = null;
  /** What moves: the slices, or the picture itself where there is no canvas. */
  let carrier: HTMLElement | null = page;
  let rows: Rows | null = null;
  let tall = 0;
  let end = 0;
  let stops: number[] = [0];
  let crossed = 0;

  const say = (next: SceneState): void => {
    if (next === state) return;
    state = next;
    onState(next);
  };
  const settle = (): void => {
    if (!loaded || state === "error") return;
    if (still && on === 1) say("still");
    else if (!awake) say("asleep");
    else say(on === 1 ? "awake" : "waking");
  };

  const write = (): void => {
    const y = scroll === "page" ? crossed * end : scroll === "auto" ? tourAt(stops, toured) : 0;
    if (on === drawnOn && y === drawnY) return;
    const glow = smoothstep(0.16, 0.85, on);
    if (y !== drawnY) {
      slices?.show(y);
      if (carrier) carrier.style.transform = `translate3d(0, ${-y}px, 0)`;
      if (rows && tall) averageOf(rows, y / tall, (y + height) / tall, light);
    }
    if (on !== drawnOn) {
      const lit = smoothstep(0.14, 0.5, on);
      const backlight = smoothstep(0, 0.12, on) * (1 - lit);
      if (cover) cover.style.opacity = String(Math.min(COVERED, 1 - lit * power));
      if (back) back.style.opacity = String(Math.max(UNSEEN, backlight));
      if (dim) dim.style.opacity = String(1 - lerp(dark, bright, smoothstep(0.3, 1, on)));
      if (mirror) mirror.style.opacity = String(lerp(mirrorAsleep, mirrorAwake, lit));
    }
    for (let i = 0; i < glows.length; i++) glows[i].style.opacity = String(Math.max(UNSEEN, light[i] * glow));
    drawnOn = on;
    drawnY = y;
  };

  const loop = createLoop({
    target: root,
    step(dt) {
      if (awake === undefined) {
        if (!loaded || !near) return false;
        waited += dt;
        steady = dt < ON_TIME ? steady + 1 : 0;
        if (steady <= STEADY && waited < PATIENCE) return true;
        onReady(); // and setAwake follows, if whoever is in charge agrees
        return false;
      }
      const goal = awake ? 1 : 0;
      if (on !== goal) on = clamp(on + dt / (awake ? WAKE : -SLEEP));
      else if (awake && scroll === "auto" && playing) toured += dt * 1000;
      if (on === 0) toured = 0;
      write();
      settle();
      if (on !== goal) return true;
      if (!awake || scroll !== "auto" || !playing || !loaded) return false;
      const left = restLeft(stops, toured);
      if (left === 0) return true;
      // Nothing moves until the rest is over, so nothing runs.
      clearTimeout(rest);
      if (left < Infinity)
        rest = setTimeout(() => {
          toured += left;
          loop.wake();
        }, left);
      return false;
    },
  });

  const fit = new ResizeObserver((entries) => {
    const across = entries.at(-1)?.contentRect.width;
    if (across && space) space.style.transform = `scale(${across / room.size[0]})`;
  });
  fit.observe(root);

  const unwatch =
    awake === undefined
      ? observeInView(
          root,
          (inView) => {
            near = inView;
            if (inView) loop.wake();
          },
          { threshold: 0.33 },
        )
      : undefined;

  const unscroll =
    scroll === "page"
      ? subscribeScrollFrame(() => {
          const box = root.getBoundingClientRect();
          const across = (window.innerHeight - box.top) / (window.innerHeight + box.height);
          crossed = clamp(invLerp(CROSSING[0], CROSSING[1], across));
        }, write)
      : undefined;

  const readLight = (): void => {
    if (!options.lit) return;
    const rgba = readCssColours(root, ["--anwyn-scene-light"]);
    if (rgba) for (let i = 0; i < 3; i++) light[i] = rgba[i] / 255;
  };

  const measure = (): void => {
    if (!shot?.naturalWidth) return;
    tall = (shot.naturalHeight / shot.naturalWidth) * width;
    end = Math.max(0, tall - height);
    stops = planStops(wanted, end, height);
    onTall(end > 0);
    const full = { sx: 0, sy: 0, sw: shot.naturalWidth, sh: shot.naturalHeight };
    const grid = glows.length || !end ? sampleGrid(shot, full, 8, 512, 2) : null;
    if (grid) {
      if (!options.lit) rows = addRows(grid, 8);
      // A page shorter than the screen goes on in its own last colour.
      const p = grid.length - 32;
      if (!end && page) page.style.backgroundColor = `rgb(${grid[p]} ${grid[p + 1]} ${grid[p + 2]})`;
    } else if (glows.length && !options.lit) {
      warnOnce(
        "scene-cors",
        'Scene couldn\'t read the colours of its shot, so the room gets a plain white light. Serve the shot with CORS and pass crossOrigin="anonymous", or pass `light`.',
      );
    }
    slices = page && sliceUp(shot, page, width, tall, height);
    if (slices) root.setAttribute("data-anwyn-sliced", "");
    else carrier = shot;
  };

  readLight();
  write();
  const needed = [...root.querySelectorAll<HTMLImageElement>(".anwyn-scene-photo, .anwyn-scene-shot")];
  const wished = [...root.querySelectorAll<HTMLImageElement>("img[data-anwyn-layer]")];
  Promise.all([
    ...needed.map((img) => whenImageReady(img, abort.signal)),
    // A room without its glow is still a room.
    ...wished.map((img) => whenImageReady(img, abort.signal).catch(() => undefined)),
  ]).then(
    () => {
      if (abort.signal.aborted) return;
      loaded = true;
      measure();
      drawnY = -1;
      write();
      if (awake === undefined) say("asleep");
      settle();
      loop.wake();
    },
    () => {
      if (abort.signal.aborted) return;
      say("error");
      on = 0;
      awake = false;
      write();
    },
  );

  return {
    setAwake(next) {
      if (state === "error" || awake === next) return;
      awake = next;
      if (still) {
        on = next ? 1 : 0;
        write();
      }
      clearTimeout(rest);
      settle();
      loop.wake();
    },
    setPlaying(next) {
      playing = next;
      clearTimeout(rest);
      loop.wake();
    },
    dispose() {
      abort.abort();
      clearTimeout(rest);
      loop.dispose();
      fit.disconnect();
      unwatch?.();
      unscroll?.();
      slices?.dispose();
      root.removeAttribute("data-anwyn-sliced");
      if (page) page.style.backgroundColor = "";
      if (carrier) carrier.style.transform = "";
    },
  };
}
