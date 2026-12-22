// Press and hold, by finger, mouse or key.
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useLatest } from "../internal/ref";

interface HoldHandlers {
  onPointerDown: (event: PointerEvent) => void;
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onKeyUp: (event: KeyboardEvent) => void;
  onBlur: () => void;
}

const isPressKey = (event: KeyboardEvent): boolean => event.key === " " || event.key === "Enter";

/** Calls `onHeld` after `ms` of holding. Letting go sooner does nothing. */
export function useHold(ms: number, blocked: () => boolean, onHeld: () => void) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  const latest = useLatest({ ms, blocked, onHeld });

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = 0;
    setHolding(false);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const handlers = useMemo((): HoldHandlers => {
    const start = (): void => {
      if (timer.current || latest.current.blocked()) return;
      setHolding(true);
      timer.current = window.setTimeout(() => {
        stop();
        latest.current.onHeld();
      }, latest.current.ms);
    };
    return {
      onPointerDown: (event) => {
        if (event.button === 0) start();
      },
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onKeyDown: (event) => {
        if (!isPressKey(event)) return;
        event.preventDefault(); // no click: a tap on a key is not a hold
        if (!event.repeat) start();
      },
      onKeyUp: (event) => {
        if (!isPressKey(event)) return;
        event.preventDefault();
        stop();
      },
      onBlur: stop,
    };
  }, [latest, stop]);

  return { holding, handlers };
}
