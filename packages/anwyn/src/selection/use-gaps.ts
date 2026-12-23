// Closes the gaps when tiles are added or removed.
import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { closeGaps, placesOf, type Places } from "./flight";

export function useGaps(
  grid: RefObject<HTMLElement | null>,
  host: RefObject<HTMLElement | null>,
  keys: readonly string[],
): void {
  const last = useRef<Places | null>(null);
  const order = JSON.stringify(keys);

  useIsoLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const now = placesOf(el);
    if (last.current && host.current) closeGaps(host.current, last.current, now);
    last.current = now;
    // A new width moves the tiles too, but that isn't a gap to close.
    const watch = new ResizeObserver(() => {
      last.current = placesOf(el);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [grid, host, order]);
}
