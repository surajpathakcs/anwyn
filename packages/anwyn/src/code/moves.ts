// Moves the lines that stayed from where they are on screen to where they now belong. No React.
import { prefersReducedMotion } from "../internal/media";

const ID = "anwyn-code";
/** Gathers speed: the block is being read when it changes. */
const EASE = "cubic-bezier(0.4, 0, 0.1, 1)";
const LINES = "code > .anwyn-code-line:not([hidden])";

interface Place {
  el: HTMLElement;
  top: number;
  /** How far in its text starts, in characters. */
  indent: number;
}

export interface Moves {
  /** Call it when the lines have changed, before the browser paints. */
  changed: (how: "move" | "swap" | "fold") => void;
  /** Notes where everything is now. */
  note: () => void;
}

const indentOf = (el: HTMLElement): number => {
  const [space] = /^[ \t]*/.exec(el.textContent) ?? [""];
  return space.replaceAll("\t", "  ").length;
};

export function createMoves(scroller: HTMLElement, ghosts: HTMLElement): Moves {
  let were = new Map<string, Place>();
  let height = 0;

  const places = (): Map<string, Place> =>
    new Map(
      Array.from(scroller.querySelectorAll<HTMLElement>(LINES), (el) => [
        el.dataset.anwynLine ?? "",
        { el, top: el.offsetTop, indent: indentOf(el) },
      ]),
    );
  const animates = "getAnimations" in scroller;
  const running = (): Animation[] =>
    animates ? scroller.getAnimations({ subtree: true }).filter(({ id }) => id === ID) : [];
  const note = (): void => {
    // Halfway through a move the height isn't the real one; what was noted when it began is.
    if (running().length > 0) return;
    were = places();
    height = scroller.offsetHeight;
  };

  /** Lines on their way out stay behind as pictures of themselves. */
  const leave = ({ el, top }: Place): void => {
    const ghost = el.cloneNode(true) as HTMLElement;
    ghost.style.top = `${top}px`;
    ghosts.append(ghost);
    const gone = (): void => ghost.remove();
    ghost.animate({ opacity: [1, 0] }, { id: ID, duration: 140, easing: "ease-out" }).finished.then(gone, gone);
  };

  const changed = (how: "move" | "swap" | "fold"): void => {
    const now = places();
    // Where the last move had got to. Read before anything is stopped.
    const midway = new Map<Element, { y: number; opacity: string }>();
    let tall = height;
    const old = running();
    for (const { effect } of old) {
      const target = effect instanceof KeyframeEffect ? effect.target : null;
      if (!target) continue;
      if (target === scroller) tall = scroller.getBoundingClientRect().height;
      else {
        const style = getComputedStyle(target);
        midway.set(target, { y: new DOMMatrixReadOnly(style.transform).m42, opacity: style.opacity });
      }
    }
    for (const animation of old) animation.cancel();

    const before = were;
    were = now;
    height = scroller.offsetHeight;
    // The first time, or while it's hidden, there's nowhere to come from. And jsdom can't animate.
    if (!animates || before.size === 0 || height === 0 || tall === 0 || prefersReducedMotion()) return;

    const { top: edge } = scroller.getBoundingClientRect();
    const inView = (top: number): boolean => edge + top > -200 && edge + top < window.innerHeight + 100;
    const move = { id: ID, duration: 420, easing: EASE };
    if (tall !== height) scroller.animate({ height: [`${tall}px`, `${height}px`] }, move);
    if (how === "fold") return;
    if (how === "swap") {
      scroller.querySelector("code")?.animate({ opacity: [0, 1] }, { id: ID, duration: 260, easing: "ease-out" });
      return;
    }

    for (const [id, place] of now) {
      const from = before.get(id);
      const mid = midway.get(place.el);
      if (!from) {
        if (!inView(place.top)) continue;
        const start = { opacity: 0, transform: "translateY(4px)", offset: 0 };
        place.el.animate([start], { ...move, duration: 320, delay: 60, fill: "backwards" });
        continue;
      }
      const y = from.top + (mid?.y ?? 0) - place.top;
      const x = from.indent - place.indent;
      if ((!y && !x && !mid) || !(inView(place.top) || inView(place.top + y))) continue;
      const start = { transform: `translate(${x}ch, ${y}px)`, offset: 0, ...(mid && { opacity: mid.opacity }) };
      place.el.animate([start], move);
    }
    for (const [id, place] of before) if (!now.has(id) && inView(place.top)) leave(place);
  };

  return { changed, note };
}
