// Measures the word before and after, gives both to an effect, and runs its clock. Nothing is left behind.
import { createLoop } from "../internal/loop";
import { easeInOutCubic, clamp, hash32, lerp, mulberry32 } from "../internal/math";
import type { Board } from "./board";
import { keep, type Room } from "./hold";
import { partsOf } from "./letters";
import { make, type Effect, type Part, type Scene, type Shot } from "./scene";
import type { WordsEffect, WordsMark } from "./types";

const EFFECTS: Record<WordsEffect, () => Promise<{ effect: Effect }>> = {
  flip: () => import("./effects/flip"),
  ink: () => import("./effects/ink"),
  sand: () => import("./effects/sand"),
  type: () => import("./effects/type"),
  mark: () => import("./effects/mark"),
  scramble: () => import("./effects/scramble"),
};
export const load = (name: WordsEffect): Promise<Effect> => EFFECTS[name]().then(({ effect }) => effect);

/** Where every letter of the word in `now` stands, from the box's left and top. */
export function shoot(box: HTMLElement, now: HTMLElement, text: string): Shot {
  const { left, top, width, height } = box.getBoundingClientRect();
  const node = now.firstChild;
  const parts: Part[] = [];
  // A board's letters are in cells of their own, and are measured by nobody.
  if (node instanceof Text && node.length === text.length) {
    const range = document.createRange();
    let at = 0;
    for (const part of partsOf(text)) {
      range.setStart(node, at);
      range.setEnd(node, (at += part.length));
      const r = range.getBoundingClientRect();
      parts.push({ text: part, x: r.left - left, y: r.top - top, w: r.width, h: r.height });
    }
  }
  return { text, parts, width, height };
}

type Staged = Pick<Scene, "layer" | "board" | "from" | "to" | "mark"> & { box: HTMLElement; now: HTMLElement };

/** All that an effect has to know. The word it leads to is already in `now`. */
function sceneOf({ box, now, turn, ...rest }: Staged & { turn: number }): Scene {
  const strut = make(now, "anwyn-words-base");
  const base = strut.getBoundingClientRect().bottom - box.getBoundingClientRect().top;
  strut.remove();
  const style = getComputedStyle(box);
  const random = mulberry32(hash32(`${rest.from.text}>${rest.to.text}>${String(turn)}`));
  return { ...rest, em: parseFloat(style.fontSize) || 16, base, rtl: style.direction === "rtl", random };
}

/** Those that need no such thing, or are drawn as soon as they come into view. */
const known = new Set<WordsEffect>(["flip", "sand", "type", "mark"]);
/**
 * The first time an effect is drawn, the graphics card builds the programs it needs, and the page waits for it. So
 * it is drawn once before, too faint to see, a moment at a time, while the word rests. Returns a way to end it.
 */
export function rehearse(name: WordsEffect, staged: Omit<Staged, "layer" | "from" | "to">): () => void {
  const { box, now } = staged;
  if (known.has(name)) return () => {};
  known.add(name);
  const layer = make(box, "anwyn-words-layer anwyn-words-faint");
  const moments = [0.1, 0.25, 0.4, 0.6, 0.85];
  let timer = 0;
  void load(name).then(
    (effect) => {
      if (!layer.isConnected) return;
      const from = shoot(box, now, now.textContent);
      // Another word, for one that stays the same would hardly be drawn.
      const to = { ...from, text: `${from.text} ` };
      const run = effect(sceneOf({ ...staged, layer, from, to, turn: 0 }));
      const next = (): void => {
        const at = moments.shift();
        if (at === undefined) {
          layer.remove();
          return;
        }
        run.draw(at * run.length, 0);
        timer = window.setTimeout(next, 120);
      };
      next();
    },
    () => layer.remove(),
  );
  return () => {
    clearTimeout(timer);
    layer.remove();
  };
}

export interface Play {
  root: HTMLElement;
  box: HTMLElement;
  now: HTMLElement;
  layer: HTMLElement;
  effect: Effect;
  from: Shot;
  text: string;
  board: Board;
  mark: WordsMark;
  /** What the box has to keep under the new word. */
  room?: Room;
  /** Which change this is: the same one always goes the same way. */
  turn: number;
  /** Reduced motion: the end, at once. */
  still: boolean;
  onDone: () => void;
}

/** Plays the change to the word that is already in `now`. Returns a function that ends it at once. */
export function play(options: Play): () => void {
  const { root, box, now, layer, effect, from, text, board, mark, room, turn, still, onDone } = options;
  box.style.width = "";
  keep(box, room);
  const to = shoot(box, now, text);
  const scene = sceneOf({ box, now, layer, board, from, to, mark, turn });
  layer.style.width = `${String(to.width)}px`;
  // Its lines stay as they will be, however wide the box is on the way there.
  now.style.width = `${String(to.width + 0.05)}px`;
  // Both words begin at the same edge: in Hebrew that's the right one.
  if (scene.rtl) for (const part of from.parts) part.x += to.width - from.width;
  const run = effect(scene);
  let time = 0;
  let over = false;
  const { width } = run;
  const glide = Math.min(run.length, 1.1);

  const end = (): void => {
    if (over) return;
    over = true;
    loop.dispose();
    delete box.dataset.anwynPlaying;
    box.style.width = "";
    if (!run.keep) layer.replaceChildren();
    // The layer lies over the whole box, whatever width the page now gives it.
    layer.style.width = now.style.width = "";
  };
  const draw = (dt: number): void => {
    run.draw(time, dt);
    const w = width ? width(time, dt) : lerp(from.width, to.width, easeInOutCubic(clamp((time / glide - 0.1) / 0.9)));
    if (from.width !== to.width) box.style.width = `${String(w)}px`;
  };
  const loop = createLoop({
    target: root,
    step(dt) {
      time = Math.min(run.length, time + dt);
      draw(dt);
      if (time < run.length) return true;
      end();
      onDone();
      return false;
    },
  });
  if (still) {
    time = run.length;
    run.draw(time, 0);
    end();
    return end;
  }
  box.dataset.anwynPlaying = run.bare ? "bare" : "";
  draw(0);
  loop.wake();
  return end;
}
