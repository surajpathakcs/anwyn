// Reads the element's shape, knows when the light is wanted, and draws it.
import { createLoop } from "../internal/loop";
import { clamp, damp, easeInOutSine } from "../internal/math";
import { SPEED, calm, ember, glint, lamp, tide, type Light } from "./lights";
import { ring, spill } from "./paint";
import { shortWay } from "./perimeter";
import { shapeOf, type Shape } from "./shape";
import type { EdgeKind, EdgeWhen } from "./types";

/** How far the light falls beside the edge, in px. The same as in the stylesheet. */
const OUT = 24;
/** Seconds to come up, to close round, and to go. */
const RISE = 0.45;
const CLOSE = 0.75;
const GO = 0.9;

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
  let since = 0;
  let level = 0;
  let head = 0;
  let begun = 0;
  let seen = false;
  let over = false;
  let focus = false;
  const lampAt = { s: 0, away: 1e4, x: 0, y: 0, to: 1e4, known: false };

  const measure = (): void => {
    const share = shape ? head / shape.edge.length : 0;
    shape = shapeOf(root);
    // Another size: the light stays where it was, as far as there is such a place.
    if (shape) head = share * shape.edge.length;
  };
  const show = (light: Light, strength: number): void => {
    if (!shape) return;
    const { edge, width, height } = shape;
    root.style.setProperty("--anwyn-edge-ring", ring(edge, light));
    root.style.setProperty("--anwyn-edge-spill", spill(edge, light, width, height, OUT));
    root.style.setProperty("--anwyn-edge-level", strength.toFixed(3));
  };
  const clear = (): void => {
    for (const name of ["ring", "spill", "level"]) root.style.removeProperty(`--anwyn-edge-${name}`);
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
    since += dt;
    level = state === "going" ? Math.max(0, level - dt / GO) : Math.min(1, level + dt / RISE);
    if (state === "on" || state === "closing")
      head += dt * pace * SPEED * (state === "closing" ? 1 - 0.6 * clamp(since / CLOSE) : 1);
    const close =
      state === "closing"
        ? easeInOutSine(clamp(since / CLOSE))
        : state === "going" && kind === "glint" && closes
          ? 1
          : 0;
    show(
      kind === "glint" ? glint(edge, head, close) : kind === "ember" ? ember(edge, time) : tide(edge, time),
      easeInOutSine(level),
    );
    if (state === "on" && when === "once" && (kind === "glint" ? head - begun >= edge.length : time >= 5.2)) end();
    if (state === "closing" && since >= CLOSE) enter("going");
    if (state === "going" && level <= 0) {
      state = "off";
      clear();
      return false;
    }
    return true;
  };
  const loop = createLoop({ target: root, step, rootMargin: "20px" });

  // Work that ends, and one time round, end with the light closing. A hover just goes.
  const closes = when === "busy" || when === "once";
  const enter = (next: State): void => {
    state = next;
    since = 0;
  };
  const end = (): void => {
    seen = true;
    if (state === "on") enter(closes && kind === "glint" ? "closing" : "going");
  };
  const isBusy = (): boolean =>
    root.getAttribute("aria-busy") === "true" || root.firstElementChild?.getAttribute("aria-busy") === "true";
  function wants(): boolean {
    if (when === "hover") return over || focus;
    if (when === "busy") return isBusy();
    return when === "always" || !seen;
  }
  const check = (): void => {
    if (!shape) return;
    const wanted = wants();
    if (still) {
      if (wanted && when !== "once" && (kind !== "pointer" || over || focus)) show(calm(shape.edge), 1);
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
      enter("on");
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
    if (root.firstElementChild) sized.observe(root.firstElementChild);
  };
  const changed = new MutationObserver((list) => {
    if (list.some(({ type }) => type === "childList")) watch();
    check();
  });
  changed.observe(root, { childList: true });
  changed.observe(root, { attributes: true, subtree: true, childList: true, attributeFilter: ["aria-busy"] });

  const onOver = (): void => {
    over = true;
    check();
  };
  const onLeave = (): void => {
    over = false;
    check();
  };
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
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") lampTo(event.clientX, event.clientY);
  };
  const onGone = (): void => {
    lampAt.known = false;
    loop.wake();
  };
  const onFocus = (event: FocusEvent): void => {
    const { target } = event;
    focus = target instanceof Element && target.matches(":focus-visible");
    if (focus && target instanceof Element && kind === "pointer" && !still) {
      const box = target.getBoundingClientRect();
      lampTo(box.left + box.width / 2, box.top + box.height / 2);
    }
    check();
  };
  const onBlur = (): void => {
    focus = false;
    check();
  };
  root.addEventListener("pointerenter", onOver);
  root.addEventListener("pointerleave", onLeave);
  root.addEventListener("focusin", onFocus);
  root.addEventListener("focusout", onBlur);
  if (kind === "pointer" && !still) {
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onGone);
  }
  measure();
  watch();
  check();

  return () => {
    loop.dispose();
    sized.disconnect();
    changed.disconnect();
    root.removeEventListener("pointerenter", onOver);
    root.removeEventListener("pointerleave", onLeave);
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("focusout", onBlur);
    window.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onGone);
    clear();
  };
}
