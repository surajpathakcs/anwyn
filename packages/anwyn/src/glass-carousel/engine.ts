// The running strip: where it is, where it's going, and drawing it through the glass or, without WebGL, flat. No React.
import { observeCanvasSize } from "../internal/canvas";
import { readCssColours } from "../internal/colour";
import { warnOnce } from "../internal/dev";
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { prefersReducedMotion } from "../internal/media";
import { createPainter, type Painter } from "./gl";
import { listen } from "./input";
import { carried, draw, FASTEST, HAND, SETTLE, WHEEL, type Motion } from "./motion";
import { createPhotos, type Photos } from "./photos";
import { copiesFor, curlOf, layStrip, mod, nearestStop, placeOf, seenAt, stopFor, wrap, type Strip } from "./strip";

/** How fast the glass takes its shape when it's first seen (1/s), and how long a late picture takes to appear (s). */
const FORM = 3.6;
const FADE = 0.35;
/** A press on a strip faster than this (px/s) stops it, and doesn't also open the picture. */
const CAUGHT = 60;
/** Scrolled further than this (px), it always goes on to another picture. */
const PUSH = 60;

export interface Glide {
  /** Brings a picture to the middle, the short way round. `tell` reports it to the app. */
  go: (index: number, tell: boolean) => void;
  /** One picture back (-1) or on (1). */
  step: (by: -1 | 1) => void;
  /** Reads the colours again. */
  recolour: () => void;
  dispose: () => void;
}

export interface GlideOptions {
  root: HTMLElement;
  /** What the strip is seen through. */
  room: HTMLElement;
  canvas: HTMLCanvasElement;
  /** How many different pictures there are. */
  count: number;
  /** One for each card, copies included. */
  ratios: readonly number[];
  start: number;
  /** Read each frame, so it can change without starting again. */
  bend: { readonly current: number };
  onIndex: (index: number) => void;
  /** How often the pictures have to be repeated to fill the room. */
  onCopies: (copies: number) => void;
}

export function createGlide(options: GlideOptions): Glide {
  const { root, room, canvas, count, ratios, start, bend, onIndex, onCopies } = options;
  const cards = [...room.querySelectorAll<HTMLElement>("[data-card]")];
  const images = cards.slice(0, count).flatMap((card) => [...card.querySelectorAll("img")]);
  const names = [...root.querySelectorAll<HTMLElement>("[data-name]")];
  const still = prefersReducedMotion();

  let strip: Strip = layStrip(ratios, 1, 0);
  let width = 0;
  let height = 0; // of a picture
  let tall = 0; // of the room, which is higher: the sides rise
  let dpr = 1;
  let radius = 0;
  let sign = 1;
  let stop = start;
  let goal = 0;
  let pull = SETTLE;
  let from = 0; // where the strip was when it was pressed
  let begun: number | null = null; // the stop it was scrolled from
  const strips: Motion = { at: 0, speed: 0 };
  const glass: Motion = { at: 0, speed: 0 };

  let painter: Painter | null = null;
  let photos: Photos | null = null;
  let clear = false; // the canvas is what's seen
  let over = false;

  const mark = (): void => {
    const now = mod(stop, count);
    for (let i = 0; i < names.length; i++) names[i].toggleAttribute("data-on", i === now);
  };
  const take = (to: number, tell: boolean): void => {
    const before = mod(stop, count);
    stop = to;
    if (before === mod(to, count)) return;
    mark();
    if (tell) onIndex(mod(to, count));
  };

  const paint = (dt: number): boolean => {
    let fading = false;
    const curl = curlOf(width, height, clear ? glass.at : 0);
    if (clear) painter?.begin(width, tall, curl, radius);
    for (let i = 0; i < cards.length; i++) {
      const wide = strip.widths[i];
      const at = sign * wrap(strip.middles[i] - strips.at, strip.round);
      const left = seenAt(at - wide / 2, curl);
      const right = seenAt(at + wide / 2, curl);
      // The real pictures and links move too: they are what's clicked, focused and, without WebGL, seen.
      cards[i].style.transform =
        `translateX(${((left + right) / 2).toFixed(2)}px) scaleX(${((right - left) / wide).toFixed(4)})`;
      if (!photos || !painter) continue;
      if (Math.abs(at) < width + wide) photos.want(i % count, wide * dpr, height * dpr);
      if (!clear || left > width / 2 + 2 || right < -width / 2 - 2) continue;
      const photo = photos.all[i % count];
      if (photo.texture && photo.shown < 1 && i < count) photo.shown = Math.min(1, photo.shown + dt / FADE);
      if (photo.texture && photo.shown < 1) fading = true;
      painter.card(at, wide, height, photo.texture, photo.shown);
    }
    return fading;
  };

  const loop = createLoop({
    target: room,
    step(dt) {
      if (!width || !height) return false;
      const arrived = draw(strips, goal, pull, dt, 0.05);
      const formed = !clear || draw(glass, clamp(bend.current, 0, 2), FORM, dt, 0.002);
      const fading = paint(dt);
      if (arrived && !fading) {
        // Back to the first time round, so the numbers stay small.
        const turns = Math.floor(stop / cards.length);
        stop -= turns * cards.length;
        if (begun !== null) begun -= turns * cards.length;
        goal = strips.at = strips.at - turns * strip.round;
        from -= turns * strip.round;
      }
      return !arrived || !formed || fading;
    },
  });

  /** On its way to a goal, or there at once if things shouldn't move by themselves. */
  const head = (to: number, how: number): void => {
    goal = to;
    pull = how;
    if (still) {
      strips.at = to;
      strips.speed = 0;
    }
    loop.wake();
  };
  const settle = (to: number, tell: boolean): void => {
    take(to, tell);
    head(placeOf(strip, to), SETTLE);
  };

  const flat = (why: "plain" | "still"): void => {
    clear = false;
    photos?.dispose();
    photos = null;
    root.dataset.anwynState = why;
    loop.wake();
  };
  const fit = (): void => {
    const first = cards.at(0);
    if (!first || !width) return;
    const style = getComputedStyle(first);
    height = first.offsetHeight;
    tall = room.clientHeight;
    radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, height / 2);
    const row = getComputedStyle(room);
    sign = row.direction === "rtl" ? -1 : 1;
    strip = layStrip(ratios, height, parseFloat(row.columnGap) || 0);
    if (!height) return;
    onCopies(copiesFor(layStrip(ratios.slice(0, count), height, parseFloat(row.columnGap) || 0), width));
    if (count < 2) strip.round = Math.max(strip.round, width * 4); // one alone never comes round
    // It stays with its picture, whatever size that is now.
    goal = strips.at = from = placeOf(strip, stop);
    strips.speed = 0;
    paint(0);
    loop.wake();
  };
  const recolour = (): void => {
    const bed = readCssColours(root, ["--anwyn-glass-bed"]);
    if (bed) painter?.setBed(bed);
    loop.wake();
  };
  const glaze = (): void => {
    if (over || still || count === 0) return;
    painter = createPainter(canvas);
    if (!painter) return;
    recolour();
    const mine = (photos = createPhotos(painter, images, {
      ready: () => loop.wake(),
      refused() {
        if (over) return;
        warnOnce(
          "glass-carousel-cors",
          "GlassCarousel can't read a picture's pixels, so it stays flat. Serve it with CORS and pass crossOrigin=\"anonymous\".",
        );
        flat("plain");
        painter?.dispose();
        painter = null;
      },
    }));
    if (width) paint(0); // asks for the pictures in view
    void mine.settled().then(() => {
      if (over || photos !== mine) return;
      // From here the canvas is seen. It starts out flat, exactly as the pictures lay, and then the sides bend.
      for (const photo of mine.all) if (photo.texture) photo.shown = 1;
      glass.at = glass.speed = 0;
      clear = true;
      if (width) paint(0);
      root.dataset.anwynState = "ready";
      loop.wake();
    });
  };

  const events = new window.AbortController();
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault(); // so it may come back
      painter = null;
      flat("plain");
    },
    { signal: events.signal },
  );
  canvas.addEventListener("webglcontextrestored", glaze, { signal: events.signal });
  // Someone going through the links by keyboard is shown each one.
  room.addEventListener(
    "focusin",
    ({ target }) => {
      if (!(target instanceof Element) || target === room || !target.matches(":focus-visible")) return;
      const at = cards.findIndex((card) => card.contains(target));
      if (at >= 0) settle(stopFor(at, cards.length, stop), true);
    },
    { signal: events.signal },
  );

  const deaf = listen(room, {
    hold() {
      begun = null;
      const fast = Math.abs(strips.speed) > CAUGHT;
      head((from = strips.at), HAND);
      return fast;
    },
    drag(by) {
      head(from - sign * by * (count < 2 ? 0.25 : 1), HAND);
    },
    release(speed) {
      if (count === 0) return;
      const going = clamp(-sign * speed, -FASTEST, FASTEST);
      if (going && !still) strips.speed = going;
      settle(count < 2 ? 0 : nearestStop(strip, carried(speed ? strips.at : goal, going)), true);
    },
    scroll(by) {
      if (count < 2) return;
      begun ??= stop;
      head(goal + sign * by, WHEEL);
      take(nearestStop(strip, goal), true);
    },
    scrolled() {
      if (begun === null) return;
      const by = goal - placeOf(strip, begun);
      const to = nearestStop(strip, goal);
      settle(to === begun && Math.abs(by) > PUSH ? to + Math.sign(by) : to, true);
      begun = null;
    },
    step: (by) => step(sign > 0 ? by : (-by as -1 | 1)),
    end: (last) => go(last ? count - 1 : 0, true),
    pick(card) {
      const at = cards.indexOf(card as HTMLElement);
      if (at >= 0) settle(stopFor(at, cards.length, stop), true);
    },
  });

  function go(index: number, tell: boolean): void {
    if (count > 0) settle(stopFor(clamp(Math.round(index), 0, count - 1), count, stop), tell);
  }
  function step(by: -1 | 1): void {
    if (count > 1) settle(stop + by, true);
  }

  root.dataset.anwynState = still ? "still" : "plain";
  mark();
  // Set before the first frame, so the strip is there the moment it's seen.
  width = room.clientWidth;
  fit();
  const unsize = observeCanvasSize(canvas, (size) => {
    width = size.cssWidth;
    dpr = size.dpr;
    fit();
  });
  glaze();

  return {
    go,
    step,
    recolour,
    dispose() {
      over = true;
      loop.dispose();
      deaf();
      events.abort();
      unsize();
      photos?.dispose();
      painter?.dispose();
      for (const card of cards) card.style.transform = "";
    },
  };
}
