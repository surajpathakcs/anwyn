// One card carried by a pointer, from lifting it to letting go. Measures once, then moves only what changes. No React.
import { createLoop } from "../internal/loop";
import { clamp, damp } from "../internal/math";
import { prefersReducedMotion } from "../internal/media";
import { createTrail } from "../internal/throw";
import type { Flights, Point } from "./flight";
import { landing, topsOf, type Lane, type Place } from "./landing";

/** How near an edge a drag starts to scroll (px), and how fast at most (px/s). */
const EDGE = 56;
const SPEED = 900;

const near = (at: number, start: number, end: number): number =>
  clamp((at - (end - EDGE)) / EDGE) - clamp((start + EDGE - at) / EDGE);

interface Column {
  el: HTMLElement;
  list: HTMLElement;
  cards: HTMLElement[];
  lane: Lane;
  box: DOMRect;
  view: DOMRect;
}

export interface Drag {
  key: string;
  move: (x: number, y: number) => void;
  /** Takes the room away again and says where it was let go: null for outside. */
  release: () => Place | null;
  /** Sends the card to wherever it is by now. Call after the change, if there is one. */
  land: () => void;
}

export function createDrag(track: HTMLElement, card: HTMLElement, flights: Flights, start: Point): Drag {
  const rect = card.getBoundingClientRect();
  const grip = { x: start.x - rect.left, y: start.y - rect.top };
  const height = card.offsetHeight;
  const was = { left: track.scrollLeft, x: window.scrollX, y: window.scrollY };
  let gap = 0;
  const columns: Column[] = Array.from(track.children, (el) => {
    // Every column has its list: Column draws them together.
    const list = el.querySelector(".anwyn-board-list") as unknown as HTMLElement;
    const style = getComputedStyle(list);
    gap = parseFloat(style.rowGap) || 0;
    const cards = Array.from(list.querySelectorAll<HTMLElement>(":scope > .anwyn-board-card"));
    const heights = cards.filter((other) => other !== card).map((other) => other.offsetHeight);
    const lane = { left: 0, right: 0, origin: 0, tops: topsOf(parseFloat(style.paddingTop) || 0, heights, gap) };
    return {
      el: el as HTMLElement,
      list,
      cards,
      lane,
      box: el.getBoundingClientRect(),
      view: list.getBoundingClientRect(),
    };
  });
  const lanes = columns.map((column) => column.lane);
  const source = columns.findIndex((column) => column.cards.includes(card));
  const from = columns[source].cards.indexOf(card);
  const room = height + gap;
  const view = track.getBoundingClientRect();

  const ghost = flights.lift(card, { x: rect.left, y: rect.top });
  ghost.setAttribute("data-anwyn-held", "");
  const trails = { x: createTrail(performance.now()), y: createTrail(performance.now()) };
  let pointer = start;
  let at: Place | null = { column: source, index: from };
  let shown = "";
  let lean = 0;
  let lastX = start.x;

  const open = (to: Place | null): void => {
    const next = to ? `${to.column}:${to.index}` : `${source}:${from}`;
    if (next === shown) return;
    shown = next;
    const target = to ?? { column: source, index: from };
    columns.forEach((column, c) => {
      let i = 0;
      column.cards.forEach((other, raw) => {
        if (other === card) return;
        const closed = c === source && raw > from ? -room : 0;
        const opened = c === target.column && i >= target.index ? room : 0;
        const value = closed + opened === 0 ? "" : `0px ${closed + opened}px`;
        if (other.style.translate !== value) other.style.translate = value;
        i++;
      });
      const over = c === to?.column;
      column.el.toggleAttribute("data-anwyn-over", over);
      column.el.toggleAttribute(
        "data-anwyn-full",
        over && column.lane.tops.length > Number(column.el.dataset.limit ?? Infinity),
      );
      column.list.style.paddingBottom = over && c !== source ? `calc(var(--anwyn-board-pad) + ${room}px)` : "";
    });
  };

  const draw = (): void => {
    const left = pointer.x - grip.x;
    const top = pointer.y - grip.y;
    ghost.style.translate = `${left}px ${top}px`;
    const dy = window.scrollY - was.y;
    const dx = window.scrollX - was.x + track.scrollLeft - was.left;
    for (const { lane, box, view: list, list: el } of columns) {
      lane.left = box.left - dx;
      lane.right = box.right - dx;
      lane.origin = list.top - dy - el.scrollTop;
    }
    const x = left + rect.width / 2;
    const y = top + height / 2;
    const inside =
      x >= view.left && x <= view.right && y >= view.top - dy - EDGE && y <= view.bottom - dy + EDGE + room;
    at = inside ? landing(lanes, x, y, height) : null;
    open(at);
  };

  const scroll = (dt: number): boolean => {
    let scrolled = false;
    const sideways = near(pointer.x, Math.max(0, view.left), Math.min(window.innerWidth, view.right));
    if (sideways !== 0) {
      const before = track.scrollLeft;
      track.scrollBy({ left: sideways * SPEED * dt, behavior: "instant" });
      scrolled = track.scrollLeft !== before;
    }
    if (at) {
      const column = columns[at.column];
      const box = column.list.getBoundingClientRect();
      const by = near(pointer.y, box.top, box.bottom) * SPEED * dt;
      if (by !== 0) {
        const before = column.list.scrollTop;
        column.list.scrollTop += by;
        if (column.list.scrollTop !== before) return true;
      }
    }
    const by = near(pointer.y, 0, window.innerHeight) * SPEED * dt;
    if (by !== 0) {
      const before = window.scrollY;
      window.scrollBy({ top: by, behavior: "instant" });
      scrolled ||= window.scrollY !== before;
    }
    return scrolled;
  };

  const loop = createLoop({
    step(dt) {
      const scrolled = scroll(dt);
      if (scrolled) draw();
      if (prefersReducedMotion()) return scrolled;
      // Leans after its sideways speed, and comes upright when the hand rests.
      const speed = dt > 0 ? (pointer.x - lastX) / dt : 0;
      lastX = pointer.x;
      lean = damp(lean, clamp(speed / 250, -4, 4), 10, dt);
      ghost.style.rotate = `${lean.toFixed(2)}deg`;
      return scrolled || Math.abs(lean) > 0.05 || speed !== 0;
    },
  });

  track.parentElement?.setAttribute("data-anwyn-carrying", "");
  draw();

  return {
    key: card.dataset.key ?? "",
    move(x, y) {
      pointer = { x, y };
      const now = performance.now();
      trails.x.add(now, x - start.x);
      trails.y.add(now, y - start.y);
      draw();
      loop.wake();
    },
    release() {
      loop.dispose();
      flights.measure(); // while the others still stand aside, so they settle from there
      track.parentElement?.removeAttribute("data-anwyn-carrying");
      for (const column of columns) {
        for (const other of column.cards) other.style.translate = "";
        column.el.removeAttribute("data-anwyn-over");
        column.el.removeAttribute("data-anwyn-full");
        column.list.style.paddingBottom = "";
      }
      return at;
    },
    land() {
      const now = performance.now();
      flights.home(
        ghost,
        { x: pointer.x - grip.x, y: pointer.y - grip.y },
        { x: trails.x.speed(now), y: trails.y.speed(now) },
      );
    },
  };
}
