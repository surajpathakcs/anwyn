// Reads the element's shape, knows when the light is wanted, and draws it.
import { createLoop } from "../internal/loop";
import { damp, easeInOutSine } from "../internal/math";
import { SPEED, calm, ember, glint, lamp, tide, type Light } from "./lights";
import { followMouse } from "./mouse";
import { wipe, write } from "./paint";
import { shortWay } from "./perimeter";
import { shapeOf, type Shape } from "./shape";
import type { EdgeKind, EdgeWhen } from "./types";

/** Seconds to come up, to close round, and to go. */
const RISE = 0.45;
const CLOSE = 0.75;
const GO = 0.9;
/** Work shorter than this many ms has no light: it would only be a flicker. */
const WAIT = 150;

export interface EdgeSettings {
  kind: EdgeKind;
  when: EdgeWhen;
  pace: number;
  still: boolean;
}

type State = "off" | "on" | "closing" | "going";

export function runEdge(root: HTMLElement, { kind, when, pace, still }: EdgeSettings): () => void {
  let shape: Shape | null = null;
  let state: State = "off";
  let time = 0;
  /** How far the tail has closed round the edge, from 0 to 1. */
  let closed = 0;
  let measured = 0;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let level = 0;
  let head = 0;
  let begun = 0;
  let seen = false;
  let under = false;
  let focus = false;
  const lampAt = { s: 0, away: 1e4, x: 0, y: 0, to: 1e4, known: false };

  const measure = (): void => {
    const share = shape ? head / shape.edge.length : 0;
    measured = 0;
    shape = shapeOf(root);
    // Another size: the light stays where it was, as far as there is such a place.
    if (shape) head = share * shape.edge.length;
  };
  const show = (light: Light, strength: number): void => {
    if (shape) write(root, shape, light, strength);
  };
  const clear = (): void => {
    state = "off";
    level = closed = 0;
    wipe(root);
  };

  const step = (dt: number): boolean => {
    if (!shape) return false;
    const { edge } = shape;
    if (kind === "pointer") {
      const target = edge.near(lampAt.x, lampAt.y);
      const wanted = wants() && lampAt.known ? target.away : 1e3;
      // A lamp that comes from far off is simply there: only one that is near is seen to move.
      lampAt.s =
        lampAt.away > 150 ? target.s : lampAt.s + shortWay(lampAt.s, target.s, edge.length) * (1 - Math.exp(-16 * dt));
      lampAt.away = damp(Math.min(lampAt.away, 220), Math.min(wanted, 220), 10, dt);
      show(lamp(edge, lampAt.s, lampAt.away), 1);
      const moved = Math.abs(shortWay(lampAt.s, target.s, edge.length)) > 0.3;
      return lampAt.away < 170 ? moved || Math.abs(lampAt.away - Math.min(wanted, 220)) > 0.3 : wanted < 150;
    }
    time += dt * pace;
    // Corners can change without a sign: under the pointer, in another theme.
    measured += dt;
    if (measured > 0.25) measure();
    level = state === "going" ? Math.max(0, level - dt / GO) : Math.min(1, level + dt / RISE);
    if (state === "on" || state === "closing") head += dt * pace * SPEED * (1 - 0.6 * closed);
    // Work that begins again opens it the way it closed.
    if (state === "closing") closed = Math.min(1, closed + dt / CLOSE);
    else if (state === "on") closed = Math.max(0, closed - dt / CLOSE);
    show(
      kind === "glint"
        ? glint(edge, head, easeInOutSine(closed))
        : kind === "ember"
          ? ember(edge, time)
          : tide(edge, time),
      easeInOutSine(level),
    );
    if (state === "on" && when === "once" && (kind === "glint" ? head - begun >= edge.length : time >= 5.2)) end();
    if (state === "closing" && closed >= 1) state = "going";
    if (state === "going" && level <= 0) {
      clear();
      return false;
    }
    return true;
  };
  const loop = createLoop({ target: root, step, rootMargin: "20px" });

  // Work that ends, and one time round, end with the light closing. A hover just goes.
  const closes = when === "busy" || when === "once";
  const end = (): void => {
    seen = true;
    // A light that has hardly come up has nothing to close: it goes.
    if (state === "on") state = closes && kind === "glint" && level > 0.9 ? "closing" : "going";
  };
  const isBusy = (): boolean =>
    root.getAttribute("aria-busy") === "true" || root.firstElementChild?.getAttribute("aria-busy") === "true";
  function wants(): boolean {
    if (when === "hover") return under || focus;
    if (when === "busy") return isBusy();
    return when === "always" || !seen;
  }
  const check = (lasting = false): void => {
    if (!shape) {
      // Nothing there to be lit, or not any more.
      clear();
      return;
    }
    const wanted = wants();
    if (!wanted || state !== "off") {
      clearTimeout(waiting);
      waiting = undefined;
    } else if (when === "busy" && !lasting) {
      waiting ??= setTimeout(() => check(true), WAIT);
      return;
    }
    if (still) {
      if (wanted && when !== "once" && (kind !== "pointer" || under || focus)) show(calm(shape.edge), 1);
      else clear();
      return;
    }
    if (kind === "pointer") {
      loop.wake();
      return;
    }
    if (wanted && state !== "on") {
      if (state === "off") {
        time = 0;
        // From the left end of the top edge: the first thing it does is run along it.
        head = shape.edge.near(-shape.width / 2, -shape.height / 2).s;
      }
      begun = head;
      state = "on";
    } else if (!wanted) end();
    if (state !== "off") loop.wake();
  };

  const sized = new ResizeObserver(() => {
    measure();
    check();
    if (kind === "pointer") return;
    if (state !== "off") loop.wake();
  });
  const watch = (): void => {
    sized.disconnect();
    sized.observe(root);
    sized.observe(document.documentElement);
    if (!root.firstElementChild) return;
    sized.observe(root.firstElementChild);
    changed.observe(root.firstElementChild, { attributeFilter: ["aria-busy", "class", "style"] });
  };
  const changed = new MutationObserver((list) => {
    if (list.some(({ type }) => type === "childList")) watch();
    measure();
    check();
  });
  changed.observe(root, { attributes: true, subtree: true, childList: true, attributeFilter: ["aria-busy"] });

  const lampTo = (x: number, y: number): void => {
    const el = root.firstElementChild;
    if (!el || !shape) return;
    const box = el.getBoundingClientRect();
    lampAt.x = x - box.left - box.width / 2;
    lampAt.y = y - box.top - box.height / 2;
    lampAt.known = true;
    const far = Math.max(Math.abs(lampAt.x) - box.width / 2, Math.abs(lampAt.y) - box.height / 2);
    if (far < 160 || lampAt.away < 170) loop.wake();
  };
  const heard = new AbortController();
  const { signal } = heard;
  const over = (is: boolean) => (): void => {
    under = is;
    check();
  };
  root.addEventListener("pointerenter", over(true), { signal });
  root.addEventListener("pointerleave", over(false), { signal });
  const onFocus = ({ type, target }: FocusEvent): void => {
    focus = type === "focusin" && target instanceof Element && target.matches(":focus-visible");
    if (focus && target instanceof Element && mouse) {
      const box = target.getBoundingClientRect();
      mouse.forget();
      lampTo(box.left + box.width / 2, box.top + box.height / 2);
    }
    check();
  };
  root.addEventListener("focusin", onFocus, { signal });
  root.addEventListener("focusout", onFocus, { signal });
  const onGone = (): void => {
    lampAt.known = false;
    loop.wake();
  };
  const mouse = kind === "pointer" && !still ? followMouse(lampTo, onGone, signal) : null;
  measure();
  watch();
  check();

  return () => {
    clearTimeout(waiting);
    loop.dispose();
    sized.disconnect();
    changed.disconnect();
    heard.abort();
    clear();
  };
}
