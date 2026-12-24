import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { tell } from "../internal/native-event";
import { createTrail } from "../internal/throw";
import { give, nearest, pull, type Scale } from "./steps";

/** How near a mark, in px, a dragged thumb is drawn to it. */
const REACH = 7;

interface Options {
  root: RefObject<HTMLDivElement | null>;
  scale: Scale;
  marks: readonly number[];
  values: readonly number[];
  disabled: boolean;
  slide: (index: number, to: number) => void;
  commit: () => boolean;
}

/** A press anywhere on the track calls the nearest thumb, which then follows until it's let go. */
export function useDrag(options: Options): (event: ReactPointerEvent<HTMLDivElement>) => void {
  const latest = useRef(options);
  const stop = useRef<() => void>(undefined);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => () => stop.current?.(), []);

  return (event) => {
    const { root, disabled, values } = latest.current;
    const el = root.current;
    const rail = event.currentTarget;
    const lane = rail.querySelector<HTMLElement>(".anwyn-slider-lane");
    if (disabled || !el || !lane || event.button !== 0) return;
    event.preventDefault();
    stop.current?.();

    const box = lane.getBoundingClientRect();
    const rtl = getComputedStyle(rail).direction === "rtl";
    const along = (x: number): number => (rtl ? box.right - x : x - box.left);
    const valueAt = (x: number): number => {
      const { min, max } = latest.current.scale;
      return min + (along(x) / (box.width || 1)) * (max - min);
    };
    const index = nearest(values, valueAt(event.clientX));
    const input = el.querySelectorAll("input")[index];
    const id = event.pointerId;
    const from = event.clientX;
    const before = values[index];
    const trail = createTrail(event.timeStamp);

    el.dataset.anwynPointed = "";
    el.dataset.anwynHeld = String(index);
    input.focus({ preventScroll: true });
    if ("setPointerCapture" in rail) rail.setPointerCapture(id);

    const place = (x: number): void => {
      const { scale, marks, slide } = latest.current;
      const reach = (REACH / (box.width || 1)) * (scale.max - scale.min);
      slide(index, pull(valueAt(x), marks, reach));
    };
    const onMove = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      if (Math.abs(e.clientX - from) > 2) el.dataset.anwynDragging = "";
      trail.add(e.timeStamp, e.clientX - from);
      const lean = Math.max(-14, Math.min(14, trail.speed(e.timeStamp) / 60));
      el.style.setProperty("--anwyn-slider-lean", `${-lean}deg`);
      const at = along(e.clientX);
      const past = at < 0 ? at : Math.max(0, at - box.width);
      const flip = rtl ? -1 : 1;
      el.style.setProperty("--anwyn-slider-past-start", `${give(Math.min(0, past), 12) * flip}px`);
      el.style.setProperty("--anwyn-slider-past-end", `${give(Math.max(0, past), 12) * flip}px`);
      place(e.clientX);
    };
    const release = (): void => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      delete el.dataset.anwynHeld;
      delete el.dataset.anwynDragging;
      for (const name of ["lean", "past-start", "past-end"]) el.style.removeProperty(`--anwyn-slider-${name}`);
      stop.current = undefined;
    };
    const onUp = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      release();
      if (latest.current.commit()) tell(input, "change");
    };
    // The page took the finger to scroll: nothing was meant.
    const onCancel = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      release();
      latest.current.slide(index, before);
      // Back where it was, so this reports nothing and only closes the gesture.
      latest.current.commit();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    stop.current = release;
    place(from);
  };
}
