import { useEffect, useState } from "react";

/**
 * The time, looked at once a minute while the list is in view. Null on the server and at first: the clock may not be
 * read while a page is being made ahead of time.
 */
export function useNow(seen: boolean): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = (): void => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const every = seen ? setInterval(tick, 60000) : undefined;
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [seen]);
  return now;
}
