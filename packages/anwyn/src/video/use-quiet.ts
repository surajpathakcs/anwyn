import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** The controls leave after this long without a move or a key (ms). */
const QUIET = 2400;

/** Whether the controls may leave. They stay for a pointer on them, or the keyboard's focus. */
export function useQuiet(frame: RefObject<HTMLElement | null>, playing: boolean): [boolean, () => void] {
  const [quiet, setQuiet] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const runs = useRef(false);

  const wait = useCallback((): void => {
    const rest = (): void => {
      if (frame.current?.querySelector(".anwyn-video-bar :focus-visible, .anwyn-video-bar:hover, [data-anwyn-held]"))
        again();
      else setQuiet(true);
    };
    const again = (): void => {
      clearTimeout(timer.current);
      if (runs.current) timer.current = setTimeout(rest, QUIET);
    };
    again();
  }, [frame]);
  const wake = useCallback((): void => {
    setQuiet(false);
    wait();
  }, [wait]);

  useEffect(() => {
    runs.current = playing;
    wait();
    return () => clearTimeout(timer.current);
  }, [playing, wait]);

  return [quiet && playing, wake];
}
