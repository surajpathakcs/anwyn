// Pressing days. The browser's own click does most of it; this adds what a click loses: a hand that slips onto the
// next day, a press while the month is still sliding in, and a stay drawn from its first day to its last. With a
// finger, sliding sideways changes the month; moving up or down still scrolls the page.
import { useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { Day } from "../internal/days";
import { useLatest } from "../internal/ref";
import { createTrail, type Trail } from "../internal/throw";
import { useFollow } from "../internal/use-follow";

/** Movement before a finger is sliding the month, in px. */
const SLOP = 10;
/** How far a mouse may slip off a day and still mean it, in px. */
const SLIP = 12;

interface Press {
  id: number;
  x: number;
  y: number;
  /** The day under the pointer once the month stood still, and whether the browser saw the press land there too. */
  day: Day;
  seen: boolean;
  /** How far the month has been slid. */
  by: number;
  sliding: boolean;
  /** A stay is being drawn from `day`. */
  drawing: boolean;
  trail: Trail;
}

interface Presses {
  go: (by: -1 | 1) => boolean;
  choose: (day: Day) => void;
  /** Whether a stay is being chosen, and if its first day already is. */
  isRange: boolean;
  isHalf: boolean;
}

const dayOf = (el: Element | null): Day => el?.closest<HTMLElement>("[data-anwyn-day]")?.dataset.anwynDay ?? "";
const dayAt = ({ clientX, clientY }: { clientX: number; clientY: number }): Day =>
  dayOf(document.elementFromPoint(clientX, clientY));

/** Ends the month's slide at once, so what is under the pointer is what was meant. Returns whether it was moving. */
function settle(el: HTMLElement): boolean {
  if (!("getAnimations" in el)) return false;
  const moves = el.getAnimations({ subtree: true }).filter((move) => move.playState === "running");
  for (const move of moves) move.finish();
  return moves.length > 0;
}

export function usePress(ref: RefObject<HTMLElement | null>, presses: Presses) {
  const now = useLatest(presses);
  const press = useRef<Press | null>(null);
  /** The click that follows has been dealt with. */
  const done = useRef(false);
  const follow = useFollow();

  const choose = (day: Day): void => {
    done.current = true;
    if (day) now.current.choose(day);
  };

  const mouseMove = (event: PointerEvent): void => {
    const held = press.current;
    if (!held?.day || held.drawing || !now.current.isRange || now.current.isHalf) return;
    if (Math.hypot(event.clientX - held.x, event.clientY - held.y) <= SLIP) return;
    const day = dayAt(event);
    if (!day || day === held.day) return;
    held.drawing = true;
    now.current.choose(held.day);
  };
  const mouseEnd = (event: PointerEvent, cancelled: boolean): void => {
    const held = press.current;
    press.current = null;
    if (!held?.day || cancelled) return;
    const day = dayAt(event);
    if (day === held.day) {
      if (!held.seen) choose(day);
    } else if (Math.hypot(event.clientX - held.x, event.clientY - held.y) <= SLIP) choose(held.day);
    else if (day && (held.drawing || now.current.isHalf)) choose(day);
  };

  const slide = (event: PointerEvent): void => {
    const held = press.current;
    const el = ref.current;
    if (!held || !el) return;
    const x = event.clientX - held.x;
    if (!held.sliding) {
      if (Math.abs(x) < SLOP || Math.abs(x) < Math.abs(event.clientY - held.y)) return;
      held.sliding = done.current = true;
      el.setAttribute("data-anwyn-dragging", "");
      if ("setPointerCapture" in el) el.setPointerCapture(held.id);
    }
    held.by = x;
    held.trail.add(event.timeStamp, x);
    el.style.setProperty("--anwyn-date-drag", `${x}px`);
  };
  const slideEnd = (event: PointerEvent, cancelled: boolean): void => {
    const held = press.current;
    const el = ref.current;
    press.current = null;
    if (!held || !el) return;
    if (!held.sliding) {
      if (!cancelled && !held.seen) choose(held.day);
      return;
    }
    el.removeAttribute("data-anwyn-dragging");
    el.style.removeProperty("--anwyn-date-drag");
    if (cancelled) return;
    const speed = held.trail.speed(event.timeStamp);
    const far = Math.abs(held.by) > el.clientWidth * 0.3;
    const flung = Math.abs(speed) > 300 && Math.sign(speed) === Math.sign(held.by) && Math.abs(held.by) > 2 * SLOP;
    if (far || flung) {
      const rtl = getComputedStyle(el).direction === "rtl";
      now.current.go(held.by < 0 !== rtl ? 1 : -1);
      return;
    }
    // Too little to be a slide, so it was a tap that slipped.
    settle(el);
    if (dayAt(event) === held.day || Math.abs(held.by) <= 2 * SLOP) choose(held.day);
  };

  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>): void => {
      done.current = false;
      if (event.button !== 0 || !event.isPrimary) return;
      const { pointerId: id, clientX: x, clientY: y, timeStamp } = event;
      const pressed = dayOf(event.target as Element);
      const day = settle(event.currentTarget) ? dayAt(event) : pressed;
      press.current = {
        id,
        x,
        y,
        day,
        seen: day === pressed,
        by: 0,
        sliding: false,
        drawing: false,
        trail: createTrail(timeStamp),
      };
      if (event.pointerType === "mouse") follow(id, mouseMove, mouseEnd);
      else follow(id, slide, slideEnd);
    },
    onClickCapture: (event: { stopPropagation: () => void; detail: number }): void => {
      if (done.current && event.detail > 0) event.stopPropagation();
      done.current = false;
    },
  };
}
