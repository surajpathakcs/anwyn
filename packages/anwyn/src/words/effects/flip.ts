// A station board. Each letter is printed on two half flaps hung on one hinge; the upper one falls by its own weight.
import { clamp } from "../../internal/math";
import { cellIn, flapsOn } from "../board";
import { wayRound } from "../letters";
import { make, type Effect } from "../scene";

/** Seconds one flap takes on the way, and the last one, with the rattle at the end. */
const PASS = 0.105;
const LAST = 0.42;
const FALL = 0.24;

interface Cell {
  way: string[];
  start: number;
  shown: number;
  still: boolean;
  /** The next letter, behind the falling flap; the letter before, still on the lower half. */
  top: HTMLElement;
  bottom: HTMLElement;
  /** The falling flap: its face, then its back. */
  face: HTMLElement;
  back: HTMLElement;
}

/** The angle of a flap that falls, hits, and springs up twice: 0 is up, 180 is down. */
export function fall(t: number, last: boolean): number {
  if (!last) return 180 * clamp(t / PASS) ** 1.55;
  if (t < FALL) return 180 * (t / FALL) ** 2.1;
  const after = (t - FALL) / (LAST - FALL);
  if (after >= 1) return 180;
  const [hop, high] = after < 0.62 ? [after / 0.62, 17] : [(after - 0.62) / 0.38, 5];
  return 180 - high * 4 * hop * (1 - hop);
}

const half = (cell: Element, kind: string): HTMLElement => {
  const el = make(cell, `anwyn-words-half anwyn-words-${kind}`);
  make(el, "anwyn-words-glyph");
  make(el, "anwyn-words-shade");
  return el;
};
const print = (el: HTMLElement, letter: string): void => {
  (el.firstElementChild as HTMLElement).textContent = letter.trim() ? letter : "\u00a0";
};
const shade = (el: HTMLElement, dark: number): void => {
  const last = el.lastElementChild as HTMLElement;
  last.style.opacity = String(Math.abs(dark));
  last.style.setProperty("--anwyn-words-light", dark < 0 ? "#fff" : "#000");
};

export const effect: Effect = ({ layer, board, from, to, random }) => {
  const olds = flapsOn(board, from.text);
  let start = 0;
  const cells = flapsOn(board, to.text).map((next, i): Cell => {
    if (i && i % board.columns === 0) layer.append(document.createElement("br"));
    const cell = cellIn(layer, board);
    make(cell, "anwyn-words-strut", next.trim() ? next : "\u00a0");
    const [top, bottom, back, face] = ["top", "bottom", "back", "face"].map((kind) => half(cell, kind));
    const one = olds[i];
    const blank = !one.trim() && !next.trim();
    // Each drum hangs a little differently, so they never move as one.
    const way = blank ? [" "] : wayRound(one, next, 2 + Math.floor(random() * 4));
    start += 0.018 + random() * 0.05;
    return { way, start, shown: -1, still: false, top, bottom, face, back };
  });
  const lengthOf = ({ way, start: s }: Cell): number => s + Math.max(0, way.length - 2) * PASS + LAST;

  return {
    length: Math.max(...cells.filter((c) => c.way.length > 1).map(lengthOf), 0.1),
    draw(t) {
      for (const cell of cells) {
        const { way, top, bottom, face, back } = cell;
        const turns = way.length - 1;
        const since = t - cell.start;
        const turn = clamp(Math.floor(since / PASS), 0, Math.max(0, turns - 1));
        if (turn !== cell.shown) {
          cell.shown = turn;
          print(face, way[turn]);
          print(bottom, way[turn]);
          print(top, way[Math.min(turn + 1, turns)]);
          print(back, way[Math.min(turn + 1, turns)]);
        }
        const last = turn >= turns - 1;
        const angle = turns < 1 || since <= 0 ? 0 : fall(since - turn * PASS, last);
        const done = last && angle >= 180 && since - turn * PASS >= LAST;
        if (done && cell.still) continue;
        cell.still = done;
        const down = angle >= 90;
        face.style.visibility = down ? "hidden" : "visible";
        back.style.visibility = down ? "visible" : "hidden";
        const turned = (angle * Math.PI) / 180;
        // The light comes from above and in front: a flap leaning out loses it, and catches it again lying back.
        if (down) {
          back.style.transform = `perspective(3.2em) rotateX(${String(180 - angle)}deg)`;
          shade(back, -0.34 * Math.sin(turned) ** 1.5);
        } else {
          face.style.transform = `perspective(3.2em) rotateX(${String(-angle)}deg)`;
          shade(face, 0.62 * Math.sin(turned) ** 1.2);
        }
        // Behind it the next letter comes out of the shadow; under it the old one goes into it.
        shade(top, turns < 1 ? 0 : 0.66 * (1 - clamp(angle / 105)) ** 0.8);
        shade(bottom, angle > 0 && angle < 180 ? 0.6 * clamp((angle - 25) / 110) * (angle > 150 ? 0.5 : 1) : 0);
      }
    },
  };
};
