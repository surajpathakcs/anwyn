import { useEffect, useRef } from "react";

/** Long enough that a mouse on its way somewhere else opens nothing. */
const REST = 80;

/** Calls back once the mouse has stayed in one place for a moment. `cancel` when it leaves. */
export function useRest(): { start: (then: () => void) => void; cancel: () => void } {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancel = (): void => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    start: (then) => {
      cancel();
      timer.current = setTimeout(then, REST);
    },
    cancel,
  };
}
