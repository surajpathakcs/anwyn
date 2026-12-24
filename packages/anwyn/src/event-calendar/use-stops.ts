// Which one thing Tab reaches: where the focus last was, or something that's coming.
import { useState } from "react";
import type { Layout } from "./layout";
import { firstStop, stopAt, type Aim } from "./stops";

export interface Place {
  active: Aim | null;
  setAim: (aim: Aim | null) => void;
  /** The day the visitor was last at, for opening it in another view. */
  day: number | null;
}

export function useStops(layout: Layout | null, days: readonly number[], today: number | null, hour: number): Place {
  const [aim, setAim] = useState<Aim | null>(null);
  const day = aim && days.includes(aim.day) ? aim.day : null;
  if (!layout) return { active: null, setAim, day };
  const stop = aim && stopAt(layout.stops, aim);
  if (aim && stop) return { active: { day: aim.day, key: stop.key, at: stop.from }, setAim, day };
  return { active: firstStop(layout.stops, today ?? days[0], hour * 60), setAim, day };
}
