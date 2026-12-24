import type { ReactElement } from "react";
import { numbers, vars } from "./chip";
import { minutesOn, useNow } from "./now";

/** The line at this minute. Drawn on its own, so that a minute going by draws nothing else. */
export function Now({
  days,
  hours,
}: {
  days: readonly number[];
  hours: readonly [number, number];
}): ReactElement | null {
  const now = useNow();
  if (now === null) return null;
  const c = days.findIndex((day) => minutesOn(now, day) !== null);
  const t = c < 0 ? -1 : (minutesOn(now, days[c]) ?? 0) / 60 - hours[0];
  if (c < 0 || t < 0 || t > hours[1] - hours[0]) return null;
  return <div className="anwyn-cal-now" aria-hidden="true" style={vars(numbers({ c, t }))} />;
}
