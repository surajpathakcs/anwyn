// What's being typed when the grid goes, or the page: it's put in as if Enter had been pressed.
import { useEffect } from "react";
import { useLatest } from "../internal/ref";
import { guardLeaving } from "./leaving";
import type { Saves } from "./saves";

export function useLeaving(typing: boolean, finish: () => boolean, saves: Saves): void {
  const latest = useLatest(() => {
    if (typing) finish();
  });
  useEffect(() => () => latest.current(), [latest]);
  useEffect(() => {
    if (!typing) return;
    const guard = guardLeaving(() => {
      latest.current();
      saves.flush();
    });
    guard(true);
    return () => guard(false);
  }, [typing, latest, saves]);
}
