import { useState } from "react";

/** How much room is left, whether to show it, and what to say aloud: once at 20, at 10 and at none. */
export function useCount(used: number, max: number | undefined): { left: number; near: boolean; said: number | null } {
  const left = max === undefined ? Infinity : Math.max(0, max - used);
  const band = left <= 0 ? 0 : left <= 10 ? 10 : left <= 20 ? 20 : null;
  const [heard, setHeard] = useState<{ band: number | null; said: number | null }>({ band, said: null });
  if (band !== heard.band) setHeard({ band, said: band === null ? null : left });
  return { left, near: max !== undefined && used > 0 && left < max / 5, said: heard.said };
}
