// Development: the queue, the per-photo colour filters, watching for photos coming into view, and the state word.
import { readCssColours } from "../internal/colour";
import { clamp } from "../internal/math";
import { DEVELOPED, DEVELOPING, ERROR, LATENT, QUEUED } from "./bodies";
import { LATENT_FALLBACK } from "./colours";
import { filmParams } from "./film";
import type { Desk } from "./layout";
import type { DevelopState } from "./types";

const FILM_WORDS = ["latent", "latent", "developing", "developed", "error"] as const;
const STAGGER = 0.7;

export interface DevelopingInit {
  desk: Desk;
  uid: string;
  /** Milliseconds. */
  duration: number;
  onState: (word: DevelopState) => void;
  wake: () => void;
}

export interface Developing {
  /** Tells `onState` the root's word, if it changed. */
  report(): void;
  setFilm(i: number, state: number): void;
  readLatent(): void;
  /** Rewrites the filters of photos part-way developed. */
  repaint(): void;
  /** Starts photo i, `age0` seconds in. */
  begin(i: number, age0: number): void;
  /** Advances the queue and the filters by `dt` seconds. True while anything is queued or developing. */
  step(dt: number): boolean;
  /** Queues latent photos as they come into view. */
  observe(): IntersectionObserver;
}

/** Sets one feFunc element's gamma parameters without building strings (jsdom has no animated numbers). */
function setFunc(fn: SVGElement, amp: number, exp: number, off: number): void {
  if ("amplitude" in fn) {
    const f = fn as SVGComponentTransferFunctionElement;
    f.amplitude.baseVal = amp;
    f.exponent.baseVal = exp;
    f.offset.baseVal = off;
  } else {
    fn.setAttribute("amplitude", String(amp));
    fn.setAttribute("exponent", String(exp));
    fn.setAttribute("offset", String(off));
  }
}

/** The R, G and B functions of each photo's filter, in photo order. */
function filterFuncs(root: HTMLElement, n: number): SVGElement[] {
  const defs = root.querySelector(".anwyn-develop-defs");
  const funcs: SVGElement[] = [];
  if (defs) {
    const filters = defs.querySelectorAll("filter");
    for (let i = 0; i < n; i++) {
      const f = filters[i] as SVGElement | undefined;
      if (!f) continue;
      funcs.push(
        f.querySelector<SVGElement>("feFuncR") ?? f,
        f.querySelector<SVGElement>("feFuncG") ?? f,
        f.querySelector<SVGElement>("feFuncB") ?? f,
      );
    }
  }
  return funcs;
}

export function createDeveloping({ desk, uid, duration, onState, wake }: DevelopingInit): Developing {
  const { root, buttons, imgs, n, still } = desk;
  const { film, wait, age } = desk.bodies;
  const funcs = filterFuncs(root, n);
  const params = new Float32Array(9);
  let lr = LATENT_FALLBACK[0] / 255;
  let lg = LATENT_FALLBACK[1] / 255;
  let lb = LATENT_FALLBACK[2] / 255;
  const seconds = duration / 1000;
  let sinceStart = Infinity;
  let filmAcc = 0;
  let lastWord: DevelopState | null = null;

  // --- state word ---
  function report(): void {
    let word: DevelopState;
    if (still) word = "still";
    else {
      let all = true;
      let any = false;
      for (let i = 0; i < n; i++) {
        const f = film[i];
        if (f !== DEVELOPED && f !== ERROR) all = false;
        if (f !== LATENT) any = true;
      }
      word = all ? "developed" : any ? "developing" : "latent";
    }
    if (word === lastWord) return;
    lastWord = word;
    onState(word);
  }

  function setFilm(i: number, state: number): void {
    film[i] = state;
    buttons[i].setAttribute("data-anwyn-film", FILM_WORDS[state]);
  }

  // --- colours ---
  function readLatent(): void {
    const bytes = readCssColours(root, ["--anwyn-develop-latent"]);
    lr = (bytes ? bytes[0] : LATENT_FALLBACK[0]) / 255;
    lg = (bytes ? bytes[1] : LATENT_FALLBACK[1]) / 255;
    lb = (bytes ? bytes[2] : LATENT_FALLBACK[2]) / 255;
  }

  function writeFilm(i: number, u: number): void {
    filmParams(u, lr, lg, lb, params);
    const k = i * 3;
    if (funcs.length < k + 3) return;
    setFunc(funcs[k], params[0], params[1], params[2]);
    setFunc(funcs[k + 1], params[3], params[4], params[5]);
    setFunc(funcs[k + 2], params[6], params[7], params[8]);
  }

  function repaint(): void {
    for (let i = 0; i < n; i++) if (film[i] === DEVELOPING) writeFilm(i, clamp(age[i] / seconds));
  }

  // --- development ---
  function begin(i: number, age0: number): void {
    sinceStart = 0;
    age[i] = age0;
    imgs[i].style.filter = `url(#${uid}-f${i})`;
    writeFilm(i, clamp(age0 / seconds));
    setFilm(i, DEVELOPING);
  }

  function finish(i: number): void {
    imgs[i].style.filter = "";
    setFilm(i, DEVELOPED);
  }

  function enqueue(i: number): void {
    let tail = -1;
    for (let j = 0; j < n; j++) if (film[j] === QUEUED && wait[j] > tail) tail = wait[j];
    wait[i] = tail >= 0 ? tail + STAGGER : Math.max(0, STAGGER - sinceStart);
    film[i] = QUEUED; // still shows latent
    report();
    wake();
  }

  function step(dt: number): boolean {
    let active = false;
    sinceStart += dt;
    filmAcc += dt;
    const write = filmAcc >= 1 / 30;
    if (write) filmAcc = 0;
    let changed = false;
    for (let i = 0; i < n; i++) {
      const f = film[i];
      if (f === QUEUED) {
        wait[i] -= dt;
        if (wait[i] <= 0) {
          begin(i, 0);
          changed = true;
        }
        active = true;
      } else if (f === DEVELOPING) {
        age[i] += dt;
        const u = age[i] / seconds;
        if (u >= 1) {
          finish(i);
          changed = true;
        } else {
          if (write) writeFilm(i, u);
          active = true;
        }
      }
    }
    if (changed) report();
    return active;
  }

  function observe(): IntersectionObserver {
    const io = new IntersectionObserver(
      (entries) => {
        const seen: number[] = [];
        for (const entry of entries) {
          const big = entry.intersectionRatio >= 0.6;
          if (
            !big &&
            !(entry.isIntersecting && entry.intersectionRect.height >= 0.5 * (entry.rootBounds?.height ?? Infinity))
          )
            continue;
          const i = Number(entry.target.getAttribute("data-anwyn-index"));
          if (!Number.isInteger(i) || i < 0 || i >= n || film[i] !== LATENT) continue;
          io.unobserve(entry.target);
          seen.push(i);
        }
        seen.sort((a, b) => a - b);
        for (const i of seen) enqueue(i);
      },
      { threshold: [0, 0.6] },
    );
    for (let i = 0; i < n; i++) if (film[i] === LATENT) io.observe(buttons[i]);
    return io;
  }

  return { report, setFilm, readLatent, repaint, begin, step, observe };
}
