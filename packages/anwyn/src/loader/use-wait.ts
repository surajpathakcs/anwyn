import { useEffect, useState } from "react";

/** The latest of the given moments, in milliseconds since this began, to have passed. -1 before the first. */
export function useWait(moments: readonly number[]): number {
  const [passed, setPassed] = useState(() => (moments.includes(0) ? 0 : -1));
  // Lists are usually written inline, so they're compared by what they say.
  const key = moments.join(" ");

  useEffect(() => {
    const timers = key.split(" ").map((text) => {
      const at = Number(text);
      // Past what a timer can hold, it would fire at once; a wait that long never comes.
      return at < 2 ** 31 ? setTimeout(() => setPassed((last) => Math.max(last, at)), at) : undefined;
    });
    return () => timers.forEach(clearTimeout);
  }, [key]);

  return passed;
}
