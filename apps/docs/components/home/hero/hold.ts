import type { Body } from "./physics";

/** What the mouse has hold of, and where it's being taken. */
export interface Held {
  b: Body;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

const controls = "button, input, label, a";
/** These are dragged for reasons of their own. */
const ownDrag = "input[type=range], [data-own-drag] :is(button, [role=slider])";

/** Lets a mouse pick the pieces up and throw them. A finger scrolls the page as it always does. */
export function holding(room: HTMLElement, bodyOf: (el: HTMLElement) => Body | undefined, onHold: () => void) {
  let held: Held | null = null;
  // A control is held only once the mouse has gone some way with it, so it can still be pressed.
  let maybe: PointerEvent | null = null;
  let wasThrown = false;
  const stop = new AbortController();
  const { signal } = stop;

  const spot = (event: PointerEvent) => {
    const { left, top } = room.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };
  const hold = (event: PointerEvent) => {
    const el = (event.target as Element).closest<HTMLElement>("[data-thing]");
    const b = el ? bodyOf(el) : undefined;
    if (!b) return;
    event.preventDefault();
    const at = spot(event);
    held = { b, ...at, dx: b.x - at.x, dy: b.y - at.y };
    onHold();
  };
  const letGo = () => {
    held = null;
    maybe = null;
  };

  room.addEventListener(
    "pointerdown",
    (event) => {
      wasThrown = false;
      const target = event.target as Element;
      if (event.pointerType !== "mouse" || event.button !== 0 || target.closest(ownDrag)) return;
      if (target.closest(controls)) maybe = event;
      else hold(event);
    },
    { signal },
  );
  addEventListener(
    "pointermove",
    (event) => {
      if (maybe && Math.hypot(event.clientX - maybe.clientX, event.clientY - maybe.clientY) > 6) {
        hold(maybe);
        maybe = null;
        wasThrown = true;
      }
      if (held) Object.assign(held, spot(event));
    },
    { signal },
  );
  addEventListener("pointerup", letGo, { signal });
  addEventListener("pointercancel", letGo, { signal });
  // Letting go of a button that was thrown doesn't press it.
  room.addEventListener(
    "click",
    (event) => {
      if (!wasThrown) return;
      wasThrown = false;
      event.preventDefault();
      event.stopPropagation();
    },
    { signal, capture: true },
  );
  room.addEventListener("dragstart", (event) => event.preventDefault(), { signal });

  return { now: () => held, letGo, stop: () => stop.abort() };
}
