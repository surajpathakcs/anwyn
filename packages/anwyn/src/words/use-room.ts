// The word has its room before it changes for the first time, and again when the page has another width.
import { useEffect, useRef, useState, type RefObject } from "react";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { fitOf, type Fit } from "./board";
import { blockOf, hold, keep, type Room } from "./hold";
import type { Places, Settings } from "./use-words";

export function useRoom(
  { root, box, now }: Places,
  { words, effect }: Settings,
  { word, round, still, busy }: { word: string; round: number; still: boolean; busy: RefObject<boolean> },
): { fit: Fit | null; rooms: RefObject<Map<string, Room>>; measure: RefObject<() => void> } {
  const [fit, setFit] = useState<Fit | null>(null);
  const rooms = useRef(new Map<string, Room>());
  const key = words.join("\u0000");
  const measure = useLatest((): void => {
    if (!root.current || !box.current || !now.current) return;
    if (effect === "flip") {
      const next = fitOf(root.current, box.current, words);
      setFit((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
      return;
    }
    rooms.current = still ? new Map<string, Room>() : hold(box.current, now.current, words);
    keep(box.current, rooms.current.get(word));
  });

  useIsoLayoutEffect(() => {
    if (!busy.current) measure.current();
  }, [effect, key, round, still, busy, measure]);
  useEffect(() => {
    if (!box.current) return;
    // Also hears it when the letters of the page's own font arrive.
    const sized = new ResizeObserver(() => {
      if (!busy.current) measure.current();
    });
    sized.observe(blockOf(box.current));
    return () => sized.disconnect();
  }, [box, busy, measure]);
  return { fit: effect === "flip" ? fit : null, rooms, measure };
}
