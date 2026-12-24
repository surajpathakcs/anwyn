// The pointer along the stars: what it would give, and giving it when it's let go.
import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useFollow } from "../internal/use-follow";
import { nearest, type Box } from "./steps";

/** A finger or mouse that moves less than this is pressing, not sliding (px). */
const SLOP = 4;
/** The click of a finger comes this long after it's let go, at most (ms). */
const LATE = 500;

interface Grip {
  from: number;
  /** The one that was pressed. */
  first: number;
  at: number;
  slid: boolean;
  /** Whether it was ever on another than the first. */
  left: boolean;
  dropped: boolean;
}

export interface SlideHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

const radiosIn = (stars: HTMLElement): HTMLInputElement[] => [...stars.querySelectorAll("input")];

interface Slide {
  /** The step the pointer would give, counted from 0, or null. */
  over: number | null;
  handlers: SlideHandlers;
}

export function useSlide(): Slide {
  const [over, setOver] = useState<number | null>(null);
  const grip = useRef<Grip | null>(null);
  /** The one just given. Until the mouse is on another, what shows is what is given and not what would be. */
  const done = useRef(-1);
  /** When the last slide ended, for the click that comes after it. */
  const ended = useRef(-Infinity);
  /** The radio last pressed, for the second press of a double click. */
  const pressed = useRef<EventTarget | null>(null);
  const follow = useFollow();

  const handlers: SlideHandlers = {
    onPointerDown(event) {
      ended.current = -Infinity;
      const stars = event.currentTarget;
      const radios = radiosIn(stars);
      if (event.button !== 0 || !event.isPrimary || radios[0].matches(":disabled")) return;
      const boxes: Box[] = radios.map((radio) => radio.getBoundingClientRect());
      const first = nearest(boxes, event.clientX, event.clientY);
      const held: Grip = { from: event.clientX, first, at: first, slid: false, left: false, dropped: false };
      grip.current = held;

      follow(
        event.pointerId,
        ({ clientX, clientY }) => {
          if (held.dropped || (!held.slid && Math.abs(clientX - held.from) < SLOP)) return;
          held.slid = true;
          held.at = nearest(boxes, clientX, clientY);
          held.left ||= held.at !== first;
          setOver(held.at);
        },
        (up, cancelled) => {
          grip.current = null;
          setOver(null);
          if (!held.slid || cancelled) return;
          ended.current = up.timeStamp;
          done.current = held.at;
          const radio = radios[held.at];
          // Back where it was, it leaves things as they were. One that never left was a press.
          if (held.dropped || (held.left && radio.checked)) return;
          if (stars.contains(document.activeElement)) radio.focus({ preventScroll: true });
          radio.click();
        },
      );
    },
    onPointerMove(event) {
      if (event.pointerType === "touch" || event.buttons !== 0) return;
      const at = radiosIn(event.currentTarget).indexOf(event.target as HTMLInputElement);
      if (at < 0 || at === done.current || event.currentTarget.querySelector(":disabled")) return;
      done.current = -1;
      setOver(at);
    },
    onPointerLeave() {
      done.current = -1;
      if (!grip.current) setOver(null);
    },
    onClickCapture(event) {
      if (event.detail === 0) {
        // A key's, or ours. A mouse that happens to rest there has no say.
        if (over !== null) done.current = over;
        setOver(null);
        return;
      }
      if (event.timeStamp - ended.current < LATE) {
        // The one that ends a slide would give what was pressed first.
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      // Whoever double-clicks everything means to give, and the second press would take it back.
      if (event.detail > 1 && event.target === pressed.current) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      pressed.current = event.target;
      done.current = radiosIn(event.currentTarget).indexOf(event.target as HTMLInputElement);
      setOver(null);
    },
    onKeyDown(event) {
      if (event.key === "Escape" && grip.current) {
        event.stopPropagation(); // a dialog around it stays open
        grip.current.slid = true;
        grip.current.dropped = true;
        setOver(null);
      } else if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        radiosIn(event.currentTarget)
          .find((radio) => radio.checked)
          ?.click();
      }
    },
  };
  return { over, handlers };
}
