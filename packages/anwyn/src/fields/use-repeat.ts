import { useEffect, useRef } from "react";

/** Does `act` once, then again and again while the press lasts, faster as it goes. */
export function useRepeat(): (act: () => void) => void {
  const end = useRef<(() => void) | null>(null);
  useEffect(() => () => end.current?.(), []);

  return (act) => {
    end.current?.();
    let wait = 200;
    let timer: ReturnType<typeof setTimeout>;
    const again = (): void => {
      act();
      wait = Math.max(40, wait * 0.85);
      timer = setTimeout(again, wait);
    };
    const stop = (): void => {
      clearTimeout(timer);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
      end.current = null;
    };
    act();
    timer = setTimeout(again, 400);
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    end.current = stop;
  };
}
