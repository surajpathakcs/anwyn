// Waits for the wheels to stop turning. A scroll has no end that every browser tells of, so it's stillness we go by.
import { useEffect, useState } from "react";

/** A wheel that hasn't moved for this long has come to rest (ms). */
const REST = 180;

export function useRest(): { stir: () => void; then: (run: () => void) => void } {
  const [rest] = useState(() => {
    let stirred = Number.NEGATIVE_INFINITY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    return {
      /** Something moved, or has been asked to. */
      stir: (): void => {
        stirred = performance.now();
      },
      /** Runs once all is still: at once if it already is. Only the last one asked for. */
      then(run: () => void): void {
        clearTimeout(timer);
        const still = REST - (performance.now() - stirred);
        if (still > 0) timer = setTimeout(() => this.then(run), still);
        else run();
      },
      stop: (): void => clearTimeout(timer),
    };
  });
  useEffect(() => rest.stop, [rest]);
  return rest;
}
