// Pours a button's second face in from where the pointer comes, and lets it run out where it leaves. No React.
import { createLoop } from "../internal/loop";
import { clamp } from "../internal/math";
import { furthest, puddle } from "./puddle";

/** How quickly it follows: a spring that never goes past its place. */
const PACE = 8.5;
/** The waves on its edge, as a share of its size: always a few, and more the faster it runs. */
const CALM = 0.045;
const WILD = 0.11;
/** So much further than the furthest corner that no wave leaves a gap there. */
const BEYOND = 1.12;
/** How long the ring from a press takes, in seconds. */
const RING = 0.75;

/** `face` is cut to the liquid, `ring` is drawn in it when it's pressed. Returns the cleanup. */
export function createPour(el: HTMLElement, face: HTMLElement, ring: SVGPathElement): () => void {
  const events = new window.AbortController();
  const from = { x: 0, y: 0 };
  const press = { x: 0, y: 0, age: RING };
  let radius = 0;
  let speed = 0;
  let time = 0;
  let isIn = false;

  const loop = createLoop({
    target: el,
    step(dt) {
      const { offsetWidth: width, offsetHeight: height } = el;
      const target = isIn ? furthest(from.x, from.y, width, height) * BEYOND : 0;
      time += dt;
      speed += (PACE * PACE * (target - radius) - 2 * PACE * speed) * dt;
      radius = Math.max(0, radius + speed * dt);
      const moving = Math.abs(target - radius) > 0.5 || Math.abs(speed) > 4;
      if (!moving) [radius, speed] = [target, 0];
      const rough = CALM + (WILD - CALM) * clamp(Math.abs(speed) / (width * 3 + 1));
      face.style.clipPath =
        !moving && isIn ? "none" : `path("${puddle(from.x, from.y, radius, moving ? rough : 0, time, height)}")`;

      press.age = Math.min(RING, press.age + dt);
      const gone = press.age / RING;
      if (gone < 1) ring.setAttribute("d", puddle(press.x, press.y, height * (0.2 + 1.9 * gone), 0.05, time, height));
      ring.style.opacity = gone < 1 ? `${0.7 * (1 - gone) ** 1.5}` : "0";
      return moving || gone < 1;
    },
  });

  const place = (event: Event): { x: number; y: number } => {
    const { width, height, left, top } = el.getBoundingClientRect();
    // By keyboard there's no place it comes from, so it's the middle.
    if (!("clientX" in event) || !width) return { x: el.offsetWidth / 2, y: el.offsetHeight / 2 };
    const { clientX, clientY } = event as PointerEvent;
    // In the button's own pixels, whatever it's scaled by.
    return {
      x: clamp((clientX - left) / width) * el.offsetWidth,
      y: clamp((clientY - top) / height) * el.offsetHeight,
    };
  };
  const look = (event: Event): void => {
    const next = el.matches(":hover, :focus-visible") && !el.matches(":disabled");
    if (next === isIn) return;
    // A puddle that's still on its way keeps its place, or it would jump.
    const whole = isIn && radius >= furthest(from.x, from.y, el.offsetWidth, el.offsetHeight);
    isIn = next;
    if (whole || radius < 1) {
      Object.assign(from, place(event));
      if (whole) radius = furthest(from.x, from.y, el.offsetWidth, el.offsetHeight) * BEYOND;
    }
    loop.wake();
  };
  const down = (event: PointerEvent): void => {
    if (event.button !== 0 || el.matches(":disabled")) return;
    Object.assign(press, place(event), { age: 0 });
    loop.wake();
  };
  const { signal } = events;
  for (const type of ["pointerenter", "pointerleave", "pointercancel", "focus", "blur"])
    el.addEventListener(type, look, { signal });
  el.addEventListener("pointerdown", down, { signal });
  // From here on it's cut here, not by the stylesheet.
  el.setAttribute("data-anwyn-pours", "");
  return () => {
    events.abort();
    loop.dispose();
    el.removeAttribute("data-anwyn-pours");
    face.style.clipPath = "";
    ring.style.opacity = "0";
  };
}
