// What the pointer does around an open list: lets go on a row, presses elsewhere, or scrolls the page away.
import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { useLatest } from "../internal/ref";

/** A press let go this soon and this near was a click, and leaves the list open. */
const CLICK_TIME = 250;
const CLICK_REACH = 4;

interface Press {
  x: number;
  y: number;
  time: number;
}

interface Pointer {
  /** Tell it of every press on the button. */
  onPress: (event: PointerEvent) => void;
  /** Whether the last press on the button was a mouse's, which has been answered before its click comes. */
  wasMouse: () => boolean;
}

export function usePointer(
  button: RefObject<HTMLElement | null>,
  pop: RefObject<HTMLElement | null>,
  open: boolean,
  on: { leave: () => void; release: (index: number) => void },
): Pointer {
  const press = useRef<Press | null>(null);
  const latest = useLatest(on);

  useEffect(() => {
    const el = button.current;
    if (!open || !el) return;
    const start = el.getBoundingClientRect();
    const within = (target: EventTarget | null): boolean =>
      target instanceof Node && (pop.current?.contains(target) ?? false);

    const onDown = (event: globalThis.PointerEvent): void => {
      if (event.target instanceof Node && el.contains(event.target)) return;
      press.current = null; // from here on, rows are chosen by clicks
      if (!within(event.target)) latest.current.leave();
    };
    const onUp = (event: globalThis.PointerEvent): void => {
      const from = press.current;
      if (!from) return;
      const near = Math.hypot(event.clientX - from.x, event.clientY - from.y) < CLICK_REACH;
      if (near && event.timeStamp - from.time < CLICK_TIME) return;
      const row = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="option"]') : null;
      if (row && within(row)) latest.current.release(Number(row.dataset.index));
      else if (!within(event.target)) latest.current.leave();
    };
    const onScroll = (): void => {
      // Only when the button moved: its own list scrolls too, and so may something elsewhere.
      const now = el.getBoundingClientRect();
      if (Math.abs(now.top - start.top) > 1 || Math.abs(now.left - start.left) > 1) latest.current.leave();
    };
    const onResize = (): void => latest.current.leave();

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
    };
  }, [button, pop, open, latest]);

  return {
    onPress: (event) => {
      press.current =
        event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY, time: event.timeStamp } : null;
    },
    wasMouse: () => press.current !== null,
  };
}
