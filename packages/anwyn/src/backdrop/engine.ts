/** The running weather: waits for its kind, and draws it no sharper and no more often than it needs. */
import { observeCanvasSize } from "../internal/canvas";
import { readCssColours } from "../internal/colour";
import { warnOnce } from "../internal/dev";
import { createLoop } from "../internal/loop";
import { clamp, mulberry32 } from "../internal/math";
import { limitOf, luminance } from "./shared";
import { joinStage, type Values } from "./stage";
import { readText, watchText } from "./text-box";
import type { BackdropKind, Kind } from "./types";

const KINDS: Record<BackdropKind, () => Promise<{ kind: Kind }>> = {
  dawn: () => import("./kinds/dawn"),
  mist: () => import("./kinds/mist"),
  leaves: () => import("./kinds/leaves"),
  water: () => import("./kinds/water"),
  paper: () => import("./kinds/paper"),
  stars: () => import("./kinds/stars"),
};
/** Seconds between two drawings. Things this slow look no better at sixty a second. */
const BETWEEN = 1 / 30;
const SLOWEST = 1 / 10;

export interface Weather {
  pace(pace: number): void;
  strength(strength: number): void;
  /** Reads the colours again. */
  colours(): void;
  dispose(): void;
}
export interface Setup {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  content: HTMLElement;
  kind: BackdropKind;
  seed: number;
  /** Reduced motion: one drawing, and no more. */
  calm: boolean;
  onState: (state: "ready" | "still") => void;
}

export function runBackdrop({ root, canvas, content, kind: name, seed, calm, onState }: Setup): Weather {
  const paper = canvas.getContext("2d", { alpha: false });
  let kind: Kind | null = null;
  let over = false;
  let pace = 1;
  let time = 0;
  let owed = Infinity;
  let between = BETWEEN;
  let late = 0;
  let sharp = 1;
  let css = { width: 0, height: 0, dpr: 1 };
  let shown = false;
  /** The colours or the text may not be what they were. */
  let stale = true;

  const random = mulberry32(seed);
  const values: Values = { uSeed: [random(), random(), random(), random()], uStrength: 1, uCount: 0 };

  const step = (dt: number): boolean => {
    if (!kind || !paper || !css.width || over) return false;
    const moves = !calm && pace > 0;
    if (moves) time += dt * pace;
    owed += dt;
    if (owed < between - 0.004) return true;
    if (stale) read();
    const { width, height } = canvas;
    const drawn = weather.stage()?.draw(kind, width, height, {
      ...values,
      uSize: [css.width, css.height],
      uPixel: width / css.width,
      uTime: time,
    });
    if (drawn === "wait") return true;
    if (!drawn) {
      over = true;
      onState("still");
      return false;
    }
    owed = 0;
    paper.drawImage(drawn, 0, drawn.height - height, width, height, 0, 0, width, height);
    if (!shown) {
      shown = true;
      onState("ready");
    }
    // Frames that keep coming late: first it's drawn less sharp, then less often.
    late = clamp(late + (dt > 0.034 ? 1 : -0.5), 0, 24);
    if (late === 24) {
      late = 0;
      if (sharp > 0.6) {
        sharp *= 0.7;
        watchSize();
      } else between = Math.min(SLOWEST, between * 1.5);
    }
    return moves;
  };
  const loop = createLoop({ target: root, step });
  const wake = (): void => {
    owed = Infinity;
    loop.wake();
  };
  const weather = joinStage(wake);

  let unwatch = (): void => undefined;
  function watchSize(): void {
    unwatch();
    if (!kind) return;
    const { sharp: own } = kind;
    unwatch = observeCanvasSize(
      canvas,
      (size) => {
        css = { width: size.cssWidth, height: size.cssHeight, dpr: size.dpr };
        const { a, b } = kind?.things?.(seed, size.cssWidth) ?? { a: [], b: [] };
        values.uCount = a.length / 4;
        if (a.length) Object.assign(values, { uA: a, uB: b });
        stale = true;
        wake();
      },
      { maxDpr: (own || 1.75) * sharp, maxPixels: 1_600_000 * sharp * sharp },
    );
  }
  function read(): void {
    stale = false;
    const { box, inks } = readText(root, content);
    values.uText = box;
    // The colours of the text go the same way as the others, whatever the app has given it.
    const names = [1, 2, 3, 4].map((n) => `--anwyn-backdrop-${String(n)}`);
    [...inks.keys()].forEach((ink, i) => {
      names.push(`--anwyn-backdrop-text-${String(i)}`);
      canvas.style.setProperty(names[4 + i], ink);
    });
    const bytes = readCssColours(canvas, names);
    if (!bytes) return;
    values.uC = [0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((c) => bytes[i * 4 + c] / 255));
    const { limit, clash } = limitOf(
      [...inks.values()].map((much, i) => {
        const at = 16 + i * 4;
        return { light: luminance(bytes[at], bytes[at + 1], bytes[at + 2]), much };
      }),
    );
    values.uLimit = limit;
    if (clash)
      warnOnce(
        "backdrop-text",
        "Some text in Backdrop is dark and some is light, and no picture can be behind both. It keeps clear of the most: give the rest a background of its own.",
      );
  }
  const change = (): void => {
    stale = true;
    loop.wake();
  };
  const unwatchText = watchText(root, content, change);

  KINDS[name]().then(
    (loaded) => {
      if (over) return;
      if (!paper) {
        onState("still");
        return;
      }
      ({ kind } = loaded);
      watchSize();
    },
    () => {
      // The still picture stays: weather that can't be fetched isn't worth an error.
      if (!over) onState("still");
    },
  );

  return {
    pace(next) {
      pace = clamp(Number.isFinite(next) ? next : 1, 0, 6);
      wake();
    },
    strength(next) {
      values.uStrength = next;
      wake();
    },
    colours: change,
    dispose() {
      over = true;
      loop.dispose();
      unwatch();
      unwatchText();
      weather.leave();
    },
  };
}
