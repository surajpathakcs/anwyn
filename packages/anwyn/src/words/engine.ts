// Measures the word before and after, gives both to an effect, and runs its clock. Nothing is left behind.
import { createLoop } from "../internal/loop";
import { easeInOutCubic, clamp, hash32, lerp, mulberry32 } from "../internal/math";
import { partsOf } from "./letters";
import { make, type Effect, type Part, type Shot } from "./scene";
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

export interface Play {
  root: HTMLElement;
  box: HTMLElement;
  now: HTMLElement;
  layer: HTMLElement;
  effect: Effect;
  from: Shot;
  text: string;
  cells: number;
  mark: WordsMark;
  /** How wide the box must stay under the new word. */
  hold: number;
  /** Which change this is: the same one always goes the same way. */
  turn: number;
  /** Reduced motion: the end, at once. */
  still: boolean;
  onDone: () => void;
}

/** Plays the change to the word that is already in `now`. Returns a function that ends it at once. */
export function play(options: Play): () => void {
  const { root, box, now, layer, effect, from, text, cells, mark, hold, turn, still, onDone } = options;
  box.style.width = "";
  box.style.minWidth = hold ? `${String(hold)}px` : "";
  const to = shoot(box, now, text);
  const strut = make(now, "anwyn-words-base");
  const base = strut.getBoundingClientRect().bottom - box.getBoundingClientRect().top;
  strut.remove();
  const style = getComputedStyle(box);
  layer.style.width = `${String(to.width)}px`;
  const rtl = style.direction === "rtl";
  // Both words begin at the same edge: in Hebrew that's the right one.
  if (rtl) for (const part of from.parts) part.x += to.width - from.width;
  const scene = {
    layer,
    cells,
    from,
    to,
    em: parseFloat(style.fontSize) || 16,
    base,
    rtl,
    mark,
    random: mulberry32(hash32(`${from.text}>${text}>${String(turn)}`)),
  };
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
    layer.style.width = "";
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
