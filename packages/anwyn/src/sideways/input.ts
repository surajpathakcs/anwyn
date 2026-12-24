// What moves it besides scrolling down: arrow keys, a sideways swipe, keyboard focus and links. No React.
import { prefersReducedMotion } from "../internal/media";
import type { Run } from "./engine";
import { centred, nextRest, rests } from "./travel";

/** Presses closer together than this carry on from where the last one was heading (ms). */
const STILL_GOING = 600;
/** A wheel that counts in lines (px each). */
const LINE = 16;

/** Whether something inside a stop can itself scroll the way the wheel turns. */
function scrollsItself(target: EventTarget | null, view: HTMLElement, by: number): boolean {
  for (let el = target instanceof Element ? target : null; el && el !== view; el = el.parentElement) {
    if (el.scrollWidth <= el.clientWidth || !/auto|scroll/.test(getComputedStyle(el).overflowX)) continue;
    // Right to left, scrollLeft runs from 0 down to minus the room.
    const room = el.scrollWidth - el.clientWidth;
    const [low, high] = getComputedStyle(el).direction === "rtl" ? [-room, 0] : [0, room];
    if (by < 0 ? el.scrollLeft > low + 1 : el.scrollLeft < high - 1) return true;
  }
  return false;
}

export function createInput(root: HTMLElement, run: Run, pace: number): () => void {
  const { view } = run;
  let goal = 0;
  let goalAt = -Infinity;
  let pressed = false;
  let frame = 0;
  let finger: { id: number; x: number } | null = null;

  /** Moves the page by as much as takes us `dx` further across. False at an end. */
  const push = (dx: number): boolean => {
    const at = run.at();
    if ((dx < 0 && at <= 0) || (dx > 0 && at >= run.distance())) return false;
    goalAt = -Infinity;
    window.scrollBy({ top: dx / pace, behavior: "instant" });
    return true;
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.target !== view || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const by = (event.key === "ArrowRight" ? 1 : -1) * run.sign() > 0 ? 1 : -1;
    const from = performance.now() - goalAt < STILL_GOING ? goal : run.at();
    goal = nextRest(rests(run.starts(), run.pad(), run.distance()), from, by);
    goalAt = performance.now();
    run.go(goal, !prefersReducedMotion());
  };

  const onWheel = (event: WheelEvent): void => {
    if (!run.travels() || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    if (scrollsItself(event.target, view, event.deltaX)) return;
    const dx = run.sign() * event.deltaX * (event.deltaMode === 1 ? LINE : 1);
    if (push(dx)) event.preventDefault();
  };

  const onDown = (event: PointerEvent): void => {
    pressed = true;
    if (event.pointerType === "touch" && run.travels()) finger = { id: event.pointerId, x: event.clientX };
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== finger?.id) return;
    push(run.sign() * (finger.x - event.clientX));
    finger.x = event.clientX;
  };
  const onUp = (): void => {
    finger = null;
  };
  const onAnyKey = (): void => {
    pressed = false;
  };

  /** Runs after the browser's own scroll, which knows nothing of the travel. */
  const later = (act: () => void): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(act);
  };

  // Tab can land in a stop out of sight. A press can't: it only reaches what is seen.
  const onFocus = (event: FocusEvent): void => {
    const target = event.target as Element;
    if (pressed || target === view || !run.travels()) return;
    later(() => {
      const box = target.getBoundingClientRect();
      const shown = view.getBoundingClientRect();
      if (box.left >= shown.left && box.right <= shown.right) return;
      run.go(centred(run.startOf(target), box.width, view.clientWidth, run.distance()), false);
    });
  };

  const arrive = (): void => {
    if (!run.travels() || location.hash.length < 2) return;
    let id = location.hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // Not encoded after all.
    }
    const target = document.getElementById(id);
    if (!target || !view.contains(target)) return;
    later(() => run.go(Math.min(run.distance(), Math.max(0, run.startOf(target) - run.pad())), false));
  };
  // Following the same link again changes no hash.
  const onClick = (event: MouseEvent): void => {
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (link instanceof HTMLAnchorElement && link.hash && link.href === location.href) arrive();
  };

  root.addEventListener("keydown", onKey);
  view.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("pointerdown", onDown, true);
  view.addEventListener("pointermove", onMove);
  view.addEventListener("pointerup", onUp);
  view.addEventListener("pointercancel", onUp);
  view.addEventListener("focusin", onFocus);
  document.addEventListener("keydown", onAnyKey, true);
  document.addEventListener("click", onClick);
  window.addEventListener("hashchange", arrive);
  arrive();

  return () => {
    cancelAnimationFrame(frame);
    root.removeEventListener("keydown", onKey);
    view.removeEventListener("wheel", onWheel);
    root.removeEventListener("pointerdown", onDown, true);
    view.removeEventListener("pointermove", onMove);
    view.removeEventListener("pointerup", onUp);
    view.removeEventListener("pointercancel", onUp);
    view.removeEventListener("focusin", onFocus);
    document.removeEventListener("keydown", onAnyKey, true);
    document.removeEventListener("click", onClick);
    window.removeEventListener("hashchange", arrive);
  };
}
