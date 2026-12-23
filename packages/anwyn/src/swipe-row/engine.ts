// The moving row: drag, wheel, spring and the ways it closes. It writes to the elements itself; React is only
// told which side is open.
import { createLoop } from "../internal/loop";
import { prefersReducedMotion } from "../internal/media";
import { whenStill } from "../internal/still";
import { createTrail, type Trail } from "../internal/throw";
import { axis, follow, fullAt, rest, shares, spring, type Side } from "./rest";

/** Closes the row that was last opened or dragged: only one is ever open. */
let closeLast: (() => void) | null = null;
/** How long a row that wasn't removed stays away, in milliseconds. */
const RETURN = 400;
/** How far the page may scroll before an open row closes, in px. */
const SCROLLED = 24;
/** An action's width where there's no layout to measure, in px. */
const SIZE = 76;

export interface SwipeParts {
  root: HTMLElement;
  front: HTMLElement;
  sides: Record<Side, HTMLElement | null>;
  more: () => HTMLElement | null;
}

export interface SwipeHost {
  full: () => boolean;
  onOpen: (side: Side | null) => void;
  /** Does the outermost action of a side. */
  run: (side: Side) => unknown;
}

export interface Swipe {
  open: (side: Side) => void;
  close: () => void;
  dispose: () => void;
}

interface Drag {
  id: number;
  x: number;
  y: number;
  from: number;
  moving: boolean;
  trail: Trail;
}

export function createSwipe({ root, front, sides, more }: SwipeParts, host: SwipeHost): Swipe {
  let now = { x: 0, speed: 0 };
  let to = 0;
  let side: Side | null = null; // the open one
  let drag: Drag | null = null;
  let leaving: Side | null = null;
  let gone = false;
  let swallow = false;
  let dir = 1;
  let top = 0;
  let wheeling = 0;
  let back = 0;
  let turning = 0;
  let disposed = false;

  const buttons = (of: Side): HTMLElement[] => {
    const all = [...(sides[of]?.querySelectorAll<HTMLElement>("button") ?? [])];
    return of === "start" ? all : all.reverse(); // outermost first
  };
  const sizes = (of: Side): number[] =>
    buttons(of).map((button) => {
      const word = button.firstElementChild;
      return word instanceof HTMLElement && word.offsetWidth > 0 ? word.offsetWidth : SIZE;
    });
  const total = (of: Side): number => sizes(of).reduce((sum, size) => sum + size, 0);
  const sideAt = (x: number): Side => (x > 0 ? "start" : "end");
  const readDirection = (): void => {
    dir = getComputedStyle(root).direction === "rtl" ? -1 : 1;
  };

  const arm = (of: Side, armed: boolean): void => {
    const el = sides[of];
    if (!el || el.hasAttribute("data-armed") === armed) return;
    el.toggleAttribute("data-armed", armed);
    el.setAttribute("data-turning", "");
    clearTimeout(turning);
    turning = window.setTimeout(() => el.removeAttribute("data-turning"), 240);
  };

  const paint = (): void => {
    const { x } = now;
    front.style.translate = x === 0 ? "" : `${x * dir}px`;
    for (const which of ["start", "end"] as const) {
      const el = sides[which];
      if (!el) continue;
      const reveal = sideAt(x) === which ? Math.abs(x) : 0;
      el.style.width = `${reveal}px`;
      if (reveal === 0) continue; // keeps their shares for the way back
      const parts = shares(reveal, sizes(which));
      buttons(which).forEach((button, i) => (button.style.flexGrow = `${parts[i]}`));
    }
  };

  const leave = async (of: Side): Promise<void> => {
    gone = true;
    root.setAttribute("data-anwyn-state", "gone");
    root.inert = true;
    await whenStill(root);
    if (disposed) return;
    const comeBack = (): void => {
      if (disposed) return;
      back = window.setTimeout(() => {
        gone = false;
        leaving = null;
        root.inert = false;
        arm(of, false);
        now = { x: 0, speed: 0 };
        to = 0;
        paint();
        root.setAttribute("data-anwyn-state", "closed");
      }, RETURN);
    };
    // A failed action brings the row back too: that is how the visitor learns it didn't happen.
    new Promise((resolve) => resolve(host.run(of))).then(comeBack, comeBack);
  };

  const loop = createLoop({
    target: root,
    step: (dt) => {
      if (drag?.moving) return false;
      now = spring(now, to, dt);
      paint();
      const moving = now.x !== to;
      if (!moving && leaving && !gone) void leave(leaving);
      return moving;
    },
  });

  const go = (target: number, speed = 0): void => {
    to = target;
    if (prefersReducedMotion()) {
      now = { x: target, speed: 0 };
      paint();
      if (leaving && !gone) void leave(leaving);
      return;
    }
    now = { x: now.x, speed };
    loop.wake();
  };

  const onPress = (event: Event): void => {
    if (!root.contains(event.target as Node)) close();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") close();
  };
  const onScroll = (): void => {
    if (Math.abs(root.getBoundingClientRect().top - top) >= SCROLLED) close();
  };
  const unwatch = (): void => {
    document.removeEventListener("pointerdown", onPress, true);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("scroll", onScroll, true);
  };
  const watch = (): void => {
    document.addEventListener("pointerdown", onPress, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  };
  const closeOthers = (): void => {
    if (closeLast !== close) closeLast?.();
    closeLast = close;
  };
  const mark = (next: Side | null): void => {
    if (next === side) return;
    unwatch();
    side = next;
    if (next) {
      closeOthers();
      top = root.getBoundingClientRect().top;
      watch();
    }
    root.setAttribute("data-anwyn-state", next ? "open" : "closed");
    host.onOpen(next);
  };

  const settle = (of: Side | null, speed = 0): void => {
    mark(of);
    go(of ? (of === "start" ? 1 : -1) * total(of) : 0, speed);
  };
  function close(): void {
    if (gone || leaving) return;
    if (side && sides[side]?.contains(document.activeElement)) {
      const button = more();
      button?.setAttribute("data-anwyn-pointed", "");
      button?.focus({ preventScroll: true });
    }
    settle(null);
  }

  const onDown = (event: PointerEvent): void => {
    swallow = false;
    const target = event.target as Element;
    if (drag || leaving || event.button !== 0 || target.closest("input, textarea, select")) return;
    readDirection();
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: now.x,
      moving: false,
      trail: createTrail(event.timeStamp),
    };
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== drag?.id) return;
    const dx = (event.clientX - drag.x) * dir;
    if (!drag.moving) {
      // A mouse let go over an iframe never told us.
      const way = event.pointerType === "mouse" && event.buttons === 0 ? "y" : axis(dx, event.clientY - drag.y);
      if (way === "y") drag = null;
      if (way !== "x" || !drag) return;
      drag.moving = true;
      // jsdom has no pointer capture.
      if ("setPointerCapture" in root) root.setPointerCapture(drag.id);
      root.setAttribute("data-anwyn-state", "dragging");
      window.getSelection()?.removeAllRanges();
      closeOthers();
    }
    const raw = drag.from + dx;
    const of = sideAt(raw);
    const wide = total(of);
    drag.trail.add(event.timeStamp, dx);
    now = { x: follow(raw, wide, host.full()), speed: 0 };
    const armed = host.full() && wide > 0 && Math.abs(now.x) >= fullAt(root.offsetWidth, wide);
    arm("start", armed && of === "start");
    arm("end", armed && of === "end");
    paint();
  };
  const release = (event: PointerEvent, cancelled: boolean): void => {
    if (event.pointerId !== drag?.id) return;
    const { moving, trail } = drag;
    drag = null;
    if (!moving) {
      // A tap on the row of an open one only closes it.
      if (!cancelled && side && front.contains(event.target as Node)) {
        swallow = true;
        close();
      }
      return;
    }
    swallow = true;
    const speed = cancelled ? 0 : trail.speed(event.timeStamp);
    const of = sideAt(now.x);
    const wide = total(of);
    const full = host.full() && !cancelled;
    const result = rest({ x: now.x, speed, width: root.offsetWidth, total: wide, full });
    arm(of, result === "full");
    root.setAttribute("data-anwyn-state", side ? "open" : "closed");
    if (result === "full") {
      mark(null);
      leaving = of;
      go(Math.sign(now.x) * root.offsetWidth, speed);
    } else settle(result === "open" ? of : null, speed);
  };
  const onUp = (event: PointerEvent): void => release(event, false);
  const onCancel = (event: PointerEvent): void => release(event, true);

  const onClick = (event: MouseEvent): void => {
    if (!swallow || event.detail === 0) return;
    swallow = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const onWheel = (event: WheelEvent): void => {
    if (drag || leaving || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    readDirection();
    const delta = -event.deltaX * (event.deltaMode === 1 ? 16 : 1) * dir;
    // Nothing to uncover that way: the browser may have the swipe.
    if (now.x === 0 && total(sideAt(delta)) === 0) return;
    event.preventDefault();
    const x = now.x + delta;
    const most = total(sideAt(x));
    now = { x: Math.sign(x) * Math.min(Math.abs(x), most), speed: 0 };
    to = now.x;
    paint();
    clearTimeout(wheeling);
    wheeling = window.setTimeout(() => {
      const of = sideAt(now.x);
      const result = rest({ x: now.x, speed: 0, width: root.offsetWidth, total: total(of), full: false });
      settle(result === "open" ? of : null);
    }, 120);
  };
  const onDragStart = (event: Event): void => event.preventDefault(); // a picture or a link would be carried off

  root.addEventListener("pointerdown", onDown);
  // On the window: a quick pull is off the row by its first move.
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  root.addEventListener("click", onClick, true);
  root.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("dragstart", onDragStart);

  return {
    open(of) {
      if (gone || leaving) return;
      readDirection();
      settle(of);
    },
    close,
    dispose() {
      disposed = true;
      if (closeLast === close) closeLast = null;
      unwatch();
      loop.dispose();
      clearTimeout(wheeling);
      clearTimeout(back);
      clearTimeout(turning);
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("dragstart", onDragStart);
    },
  };
}
