// A word shown for a moment, to someone who let go too soon.
import { useCallback, useEffect, useRef, useState } from "react";

const SHOWN_FOR = 1500;

export function useNudge() {
  const [nudging, setNudging] = useState(false);
  const timer = useRef(0);

  const forget = useCallback(() => {
    clearTimeout(timer.current);
    setNudging(false);
  }, []);
  const nudge = useCallback(() => {
    clearTimeout(timer.current);
    setNudging(true);
    timer.current = window.setTimeout(() => setNudging(false), SHOWN_FOR);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return { nudging, nudge, forget };
}
