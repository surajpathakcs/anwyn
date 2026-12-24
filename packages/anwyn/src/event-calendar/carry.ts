// An event carried, stretched or drawn by a pointer, from lifting to letting go. It writes styles, never state. No React.
import { createNudge, edgeSpeed } from "../internal/edge-scroll";
import { createLoop } from "../internal/loop";
import { partsOf } from "./find";
import { createGhost } from "./ghost";
import { byDays, carried, drawn, drawnDays, same, stretched, stretchedDays, type Rules } from "./move";
import { DAY, dayOf, minuteOf, type Span } from "./stamps";
import { surfaceOf } from "./surface";

export interface Held {
  /** What's in hand, or null to draw a new one. */
  id: string | null;
  title: string;
  tone: string;
  span: Span;
  allDay: boolean;
  /** The whole of it, or one edge. */
  part: "all" | "start" | "end";
}

export interface CarryOptions {
  body: HTMLElement;
  layer: HTMLElement;
  area: HTMLElement;
  /** The element pressed, when there is one. */
  chip: HTMLElement | null;
  held: Held;
  start: { x: number; y: number };
  rules: Rules;
  /** The words on it: its time over the hours, its days over cells. */
  write: (span: Span, over: "hours" | "days") => string;
}

export interface Carry {
  move: (x: number, y: number) => void;
  /** Lets go, and says what it would become: null for nowhere. */
  release: () => Span | null;
  /** Sends the copy to where the event is by now. Call after the change, if there is one. */
  land: () => void;
  /** The page was drawn again beneath it. */
  refresh: () => void;
  dispose: () => void;
}

export function createCarry({ body, layer, area, chip, held, start, rules, write }: CarryOptions): Carry {
  const surface = surfaceOf(area);
  const scroller = area.closest<HTMLElement>("[data-scroll]");
  const { id, span, part } = held;
  const from = surface.at(start.x, start.y);
  const overHours = surface.kind === "hours";
  let pointer = start;
  let now: Span | null = null;
  let shown: string | null = null;

  // The copy is as wide as a day: it's read more easily, and shows where it will go.
  const box = chip?.getBoundingClientRect();
  const width = box ? (overHours ? surface.column() - 6 : box.width) : 0;
  const grip = box
    ? { x: ((start.x - box.left) / Math.max(1, box.width)) * width, y: start.y - box.top }
    : { x: 0, y: 0 };
  const ghost = chip && part === "all" ? createGhost(body, layer, chip, width) : null;
  // The second half of a night was taken by its own top, which isn't where the night begins.
  const lag = overHours && box ? from.day * DAY + surface.at(start.x, box.top).minute - span.start : 0;
  const opens = lag < rules.step;

  const mark = (): void => {
    if (id !== null) for (const one of partsOf(body, id)) one.setAttribute("data-anwyn-away", part);
  };

  const result = (): Span | null => {
    const { x, y } = pointer;
    if (!surface.holds(x, y)) return null;
    const spot = surface.at(x, y);
    if (overHours) {
      const at = spot.day * DAY + spot.minute;
      if (id === null) return drawn(from.day * DAY + from.minute, at, rules.step);
      if (part !== "all") return stretched(span, part, at, rules.step);
      const top = surface.at(x, y - grip.y).minute - lag;
      const raw = spot.day * DAY + top;
      return opens ? carried(span, spot.day, top, rules) : carried(span, dayOf(raw), minuteOf(raw), rules);
    }
    if (id === null) return drawnDays(from.day, spot.day);
    return part === "all" ? byDays(span, spot.day - from.day) : stretchedDays(span, part, spot.day);
  };

  const draw = (): void => {
    ghost?.moveTo(pointer.x - grip.x, pointer.y - grip.y);
    now = result();
    const next = now ? `${now.start} ${now.end}` : "";
    if (next === shown) return;
    shown = next;
    const when = write(now ?? span, surface.kind);
    ghost?.write(when);
    surface.show(now, ghost ? undefined : { title: held.title, when, tone: held.tone });
  };

  const page = document.scrollingElement ?? document.documentElement;
  const nudge = { across: createNudge(), down: createNudge(), page: createNudge() };
  const scroll = (dt: number): boolean => {
    if (!surface.holds(pointer.x, pointer.y)) return false;
    if (scroller) {
      const view = scroller.getBoundingClientRect();
      const across = nudge.across(scroller, "x", edgeSpeed(pointer.x, view.left, view.right) * dt);
      const [top, bottom] = [Math.max(0, view.top), Math.min(window.innerHeight, view.bottom)];
      if (overHours && nudge.down(scroller, "y", edgeSpeed(pointer.y, top, bottom) * dt)) return true;
      if (across) return true;
    }
    return nudge.page(page, "y", edgeSpeed(pointer.y, 0, window.innerHeight) * dt);
  };
  const loop = createLoop({ step: scroll });
  const onScroll = (): void => {
    surface.measure();
    draw();
  };
  window.addEventListener("scroll", onScroll, { capture: true, passive: true });

  mark();
  body.setAttribute("data-anwyn-carrying", part);
  draw();

  const stop = (): void => {
    loop.dispose();
    window.removeEventListener("scroll", onScroll, { capture: true });
    body.removeAttribute("data-anwyn-carrying");
    surface.show(null);
    if (!ghost && id !== null) for (const one of partsOf(body, id)) one.removeAttribute("data-anwyn-away");
  };

  return {
    move(x, y) {
      pointer = { x, y };
      draw();
      loop.wake();
    },
    release() {
      stop();
      return now && id !== null && same(now, span) ? null : now;
    },
    land: () => ghost?.land(),
    refresh() {
      mark();
      onScroll();
    },
    dispose() {
      stop();
      ghost?.drop();
    },
  };
}
