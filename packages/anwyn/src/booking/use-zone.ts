// What only the browser knows, the time and the visitor's zone, and the zone the visitor picks.
import { useState, useSyncExternalStore } from "react";
import { knownZone } from "./slots";

const never = (): (() => void) => () => undefined;
const everyHalfMinute = (changed: () => void): (() => void) => {
  const timer = setInterval(changed, 30_000);
  return () => clearInterval(timer);
};
// To the minute, so that two reads in one render agree.
const thisMinute = (): number => Math.floor(Date.now() / 60_000) * 60_000;
const ownZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export interface Zone {
  /** To the minute. 0 on the server and while hydrating. */
  now: number;
  zone: string;
  pick: (zone: string) => void;
}

/** A picked zone holds until the `timeZone` given changes. */
export function useZone(timeZone: string | undefined): Zone {
  const now = useSyncExternalStore(everyHalfMinute, thisMinute, () => 0);
  const visitor = useSyncExternalStore(never, ownZone, () => "UTC");
  const [picked, setPicked] = useState<{ over: string | undefined; zone: string } | null>(null);
  const zone = knownZone(picked && picked.over === timeZone ? picked.zone : (timeZone ?? visitor));
  return { now, zone, pick: (next) => setPicked({ over: timeZone, zone: next }) };
}
