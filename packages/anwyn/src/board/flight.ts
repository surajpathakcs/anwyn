// Cards in the air, in a layer above everything, and cards gliding to where they are now. No React.
import { createLoop } from "../internal/loop";
import { prefersReducedMotion } from "../internal/media";
import { remaining } from "./landing";

export const CARD = ".anwyn-board-list > .anwyn-board-card";
const GLIDE = "anwyn-board-glide";
const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

export const cardsOf = (within: Element): HTMLElement[] => Array.from(within.querySelectorAll<HTMLElement>(CARD));
export const cardOf = (within: Element, key: string): HTMLElement | undefined =>
  cardsOf(within).find((card) => card.dataset.key === key);

const animationsOf = (el: Element): Animation[] => ("getAnimations" in el ? el.getAnimations() : []);

/** A card is always in a list. */
const listOf = (card: HTMLElement): HTMLElement => card.closest(".anwyn-board-list") as unknown as HTMLElement;

export interface Point {
  x: number;
  y: number;
}

interface Flight {
  ghost: HTMLElement;
  at: Point;
  from: Point | null;
  speed: Point;
  time: number;
}

/** A card's place inside what scrolls, so that scrolling is not mistaken for moving. */
interface Seen extends Point {
  list: string;
}

export interface Flights {
  /** A copy of a card in the layer, at `at` in the window. The card itself goes out of sight. */
  lift: (card: HTMLElement, at: Point) => HTMLElement;
  /** Sends a lifted copy to wherever the card with its key now is. */
  home: (ghost: HTMLElement, at: Point, speed: Point) => void;
  /** Notes where the cards are drawn. Call just before changing them. */
  measure: () => void;
  /** After a change: everything that moved goes there from where it was noted. */
  update: () => void;
  /** The same, only if nothing has done it since `measure`. */
  settle: () => void;
  dispose: () => void;
}

export function createFlights(track: HTMLElement, layer: HTMLElement): Flights {
  const flights = new Map<string, Flight>();
  let seen = new Map<string, Seen>();
  let noted = false;

  const place = (el: HTMLElement, { x, y }: Point): void => {
    el.style.translate = `${x}px ${y}px`;
  };
  const show = (on: boolean): void => {
    if ("showPopover" in layer && layer.isConnected && layer.matches(":popover-open") !== on) layer.togglePopover(on);
  };
  const land = (key: string): void => {
    flights.get(key)?.ghost.remove();
    flights.delete(key);
    cardOf(track, key)?.removeAttribute("data-anwyn-flying");
    if (!layer.firstChild) show(false);
  };

  const loop = createLoop({
    step(dt) {
      let busy = false;
      for (const [key, flight] of flights) {
        const { from, speed } = flight;
        if (!from) continue; // still in hand
        const card = cardOf(track, key);
        flight.time += dt;
        const x = remaining(from.x, speed.x, flight.time);
        const y = remaining(from.y, speed.y, flight.time);
        if (!card || (flight.time > 0.2 && Math.abs(x) < 0.5 && Math.abs(y) < 0.5) || flight.time > 0.8) {
          land(key);
          continue;
        }
        card.setAttribute("data-anwyn-flying", "");
        const to = card.getBoundingClientRect();
        flight.at = { x: to.left + x, y: to.top + y };
        place(flight.ghost, flight.at);
        busy = true;
      }
      return busy;
    },
  });

  const lift = (card: HTMLElement, at: Point): HTMLElement => {
    const key = card.dataset.key ?? "";
    land(key);
    const ghost = card.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    ghost.setAttribute("aria-hidden", "true");
    for (const el of [ghost, ...ghost.querySelectorAll("[id]")]) el.removeAttribute("id");
    ghost.removeAttribute("data-anwyn-lifted");
    ghost.style.width = `${card.offsetWidth}px`;
    ghost.style.height = `${card.offsetHeight}px`;
    place(ghost, at);
    layer.append(ghost);
    show(true);
    card.setAttribute("data-anwyn-flying", "");
    flights.set(key, { ghost, at, from: null, speed: { x: 0, y: 0 }, time: 0 });
    return ghost;
  };

  const home = (ghost: HTMLElement, at: Point, speed: Point): void => {
    const key = ghost.dataset.key ?? "";
    const card = cardOf(track, key);
    ghost.removeAttribute("data-anwyn-held");
    ghost.style.rotate = "";
    if (!card || prefersReducedMotion()) {
      land(key);
      return;
    }
    const to = card.getBoundingClientRect();
    flights.set(key, { ghost, at, from: { x: at.x - to.left, y: at.y - to.top }, speed, time: 0 });
    card.setAttribute("data-anwyn-flying", "");
    loop.wake();
  };

  const read = (): Map<string, Seen> => {
    const board = track.getBoundingClientRect();
    return new Map(
      cardsOf(track).map((card) => {
        const box = card.getBoundingClientRect();
        const list = listOf(card);
        return [
          card.dataset.key ?? "",
          {
            x: box.left - board.left + track.scrollLeft,
            y: box.top - board.top + list.scrollTop,
            list: list.dataset.column ?? "",
          },
        ];
      }),
    );
  };

  const update = (): void => {
    noted = false;
    if (prefersReducedMotion()) {
      for (const key of [...flights.keys()]) land(key);
      seen = read();
      return;
    }
    for (const card of cardsOf(track))
      for (const animation of animationsOf(card)) if (animation.id === GLIDE) animation.cancel();
    const now = read();
    const board = track.getBoundingClientRect();
    for (const card of cardsOf(track)) {
      const key = card.dataset.key ?? "";
      const is = now.get(key);
      const was = seen.get(key);
      if (!is || flights.has(key)) continue;
      if (!was) {
        if (seen.size > 0 && "animate" in card)
          card.animate({ opacity: [0, 1], scale: ["0.96", "1"] }, { duration: 240, easing: EASE });
        continue;
      }
      const by = { x: was.x - is.x, y: was.y - is.y };
      if (Math.abs(by.x) < 0.5 && Math.abs(by.y) < 0.5) continue;
      if (was.list === is.list) {
        if ("animate" in card)
          card.animate({ translate: [`${by.x}px ${by.y}px`, "0px 0px"] }, { id: GLIDE, duration: 240, easing: EASE });
        continue;
      }
      // Its column clips it, so it crosses in the layer.
      const at = {
        x: was.x + board.left - track.scrollLeft,
        y: was.y + board.top - listOf(card).scrollTop,
      };
      home(lift(card, at), at, { x: 0, y: 0 });
    }
    seen = now;
  };

  return {
    lift,
    home,
    update,
    measure() {
      seen = read();
      noted = true;
    },
    settle() {
      if (noted) update();
    },
    dispose() {
      loop.dispose();
      for (const key of [...flights.keys()]) land(key);
    },
  };
}
