// Runs the border off one card towards the next, and draws it round that one from the side it came from. No React.
import { facing, halves, type Card } from "./halves";

/** Where something is in the grid, to a part of a pixel, also if the grid itself is drawn larger or smaller. */
export function boxIn(grid: HTMLElement, el: HTMLElement): Card {
  const [all, own] = [grid.getBoundingClientRect(), el.getBoundingClientRect()];
  const ratio = grid.offsetWidth / all.width || 1;
  const by = Math.abs(ratio - 1) < 0.01 ? 1 : ratio; // that's only the rounding of offsetWidth
  return { x: (own.x - all.x) * by, y: (own.y - all.y) * by, width: own.width * by, height: own.height * by };
}

/** Off at once, and as fast as the new one starts, so the two are one movement. */
const LEAVES = { duration: 220, easing: "cubic-bezier(0.4, 0, 0.7, 0.6)" };
const ARRIVES = { duration: 300, easing: "cubic-bezier(0.2, 0.5, 0.1, 1)" };
/** The new one starts just before the old one has gone. */
const WAIT = 170;

/** A card's border and dot, while they come or go. */
interface Drawn {
  group: SVGGElement;
  lines: SVGPathElement[];
  dot: SVGCircleElement;
  moves: Animation[];
}
export interface Drawing {
  /** From one card to another. Asked for the way back, or a third, it goes on from what's drawn. */
  go: (from: HTMLElement, to: HTMLElement) => void;
  /** Ends it at once. The frame is where it should be. */
  stop: () => void;
}

export function createDrawing(grid: HTMLElement): Drawing {
  const ink = grid.querySelector<SVGSVGElement>(".anwyn-radio-cards-ink");
  const cards = new Map<HTMLElement, Drawn>();

  const make = <K extends keyof SVGElementTagNameMap>(name: K, into: SVGElement): SVGElementTagNameMap[K] =>
    into.appendChild(document.createElementNS("http://www.w3.org/2000/svg", name));

  const add = (el: HTMLElement, other: HTMLElement): Drawn | null => {
    if (!ink) return null;
    const box = boxIn(grid, el);
    const group = make("g", ink);
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const lines = halves(box, radius, facing(box, boxIn(grid, other))).map((d) => {
      const line = make("path", group);
      line.setAttribute("d", d);
      line.setAttribute("pathLength", "1");
      return line;
    });
    const dot = make("circle", group);
    const ring = el.querySelector<HTMLElement>(".anwyn-radio-card-dot");
    if (ring) {
      const { x, y, width } = boxIn(grid, ring);
      dot.setAttribute("cx", String(x + width / 2));
      dot.setAttribute("cy", String(y + width / 2));
      dot.setAttribute("r", String(width * 0.35)); // a ring of 0.3 of its size, up to its edge
      dot.style.strokeWidth = `${width * 0.3}px`;
    }
    const drawn = { group, lines, dot, moves: [] };
    cards.set(el, drawn);
    return drawn;
  };

  const stop = (): void => {
    for (const { group, moves } of cards.values()) {
      for (const move of moves) move.cancel();
      group.remove();
    }
    cards.clear();
    grid.removeAttribute("data-anwyn-draws");
  };

  /** Draws all of a card, or none of it, from as much as there is now. */
  const turn = (drawn: Drawn, isOn: boolean, was: number | null, delay: number): void => {
    const missing = was ?? parseFloat(getComputedStyle(drawn.lines[0]).strokeDashoffset);
    const size = was === null ? getComputedStyle(drawn.dot).scale : String(1 - was);
    for (const move of drawn.moves) move.cancel();
    const { duration, easing } = isOn ? ARRIVES : LEAVES;
    // What's left to do takes its share of the time.
    const share = Math.max(0.35, isOn ? missing : 1 - missing);
    const timing: KeyframeAnimationOptions = { duration: duration * share, delay, easing, fill: "both" };
    drawn.moves = [
      ...drawn.lines.map((line) => line.animate({ strokeDashoffset: [missing, isOn ? 0 : 1] }, timing)),
      drawn.dot.animate({ scale: [size === "none" ? "1" : size, isOn ? "1" : "0"] }, { ...timing, delay: delay / 2 }),
    ];
  };

  return {
    go(from, to) {
      if (!ink || !("animate" in ink)) return;
      const isFirst = cards.size === 0;
      if (isFirst) {
        const old = add(from, to);
        if (old) turn(old, false, 0, 0);
      } else for (const [el, drawn] of cards) if (el !== to) turn(drawn, false, null, 0);
      const known = cards.get(to);
      const next = known ?? add(to, from);
      if (!next) return;
      turn(next, true, known ? null : 1, isFirst ? WAIT : 0);
      grid.setAttribute("data-anwyn-draws", "");
      Promise.all([...cards.values()].flatMap(({ moves }) => moves.map((move) => move.finished))).then(
        stop,
        () => undefined, // it was turned round, or stopped
      );
    },
    stop,
  };
}
