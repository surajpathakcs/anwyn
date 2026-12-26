import { useEffect, useRef, useState } from "react";
import { useLatest } from "../internal/ref";
import type { Point } from "./layout";

export interface Joining {
  from: string;
  /** Where the loose end is, while it's drawn with a pointer. */
  to: Point | null;
}

interface Options {
  toSheet: (clientX: number, clientY: number) => Point;
  /** Whether a line could end there. */
  can: (from: string, to: string) => boolean;
  join: (from: string, to: string) => void;
  root: React.RefObject<HTMLElement | null>;
}

const stepAt = (x: number, y: number, root: HTMLElement | null): string | null => {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-anwyn-flow-step]");
  return el && root?.contains(el) ? (el.dataset.anwynFlowStep ?? null) : null;
};

/** Drawing a line: pulled from a handle to a step, or a press on the handle and then on the step. */
export function useJoining(options: Options) {
  const [joining, setJoining] = useState<Joining | null>(null);
  const latest = useLatest(options);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const isOn = joining !== null;
  useEffect(() => {
    if (!isOn) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      stop.current?.();
      setJoining(null);
    };
    const onDown = (event: PointerEvent): void => {
      const root = latest.current.root.current;
      if (!root?.contains(event.target as Node)) setJoining(null);
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [isOn, latest]);

  const [start] = useState(
    () => (from: string, event: { pointerId: number; clientX: number; clientY: number } | null) => {
      if (!event) {
        setJoining((old) => (old?.from === from && old.to === null ? null : { from, to: null }));
        return;
      }
      const { pointerId, clientX, clientY } = event;
      let drawn = false;
      const onMove = (move: PointerEvent): void => {
        if (move.pointerId !== pointerId) return;
        if (!drawn && Math.hypot(move.clientX - clientX, move.clientY - clientY) < 5) return;
        drawn = true;
        setJoining({ from, to: latest.current.toSheet(move.clientX, move.clientY) });
      };
      const finish = (): void => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        stop.current = null;
      };
      const onUp = (up: PointerEvent): void => {
        if (up.pointerId !== pointerId) return;
        finish();
        if (!drawn) return;
        const to = stepAt(up.clientX, up.clientY, latest.current.root.current);
        setJoining(null);
        if (to !== null && latest.current.can(from, to)) latest.current.join(from, to);
        // Let go on its own handle, the browser sends a click too, which would start another.
        const swallow = (click: Event): void => {
          click.stopPropagation();
          click.preventDefault();
        };
        window.addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", swallow, true));
      };
      const onCancel = (): void => {
        finish();
        setJoining(null);
      };
      stop.current?.();
      stop.current = finish;
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
    },
  );

  return { joining, start, end: () => setJoining(null) };
}
