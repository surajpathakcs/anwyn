// The time where the visitor is. Unknown on the server and while hydrating, so both write the same page.
import { useSyncExternalStore } from "react";
import { localToday } from "../internal/day-context";
import { DAY, dayOf, stampOf } from "./stamps";

const MINUTE = 60_000;

/** For handlers and client snapshots, never a server render. */
export function nowStamp(): number {
  const now = new Date();
  return stampOf(localToday()) + now.getHours() * 60 + now.getMinutes();
}

function everyMinute(onChange: () => void): () => void {
  let timer = 0;
  const wait = (): void => {
    timer = window.setTimeout(
      () => {
        onChange();
        wait();
      },
      MINUTE - (Date.now() % MINUTE) + 50,
    );
  };
  // A tab that was hidden may have slept through some.
  document.addEventListener("visibilitychange", onChange);
  wait();
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

const unknown = (): null => null;
export const useNow = (): number | null => useSyncExternalStore(everyMinute, nowStamp, unknown);
/** Only changes at midnight. */
export const useNowDay = (): number | null => useSyncExternalStore(everyMinute, () => dayOf(nowStamp()), unknown);

/** Minutes since midnight, if it's that day. */
export const minutesOn = (now: number, day: number): number | null => (dayOf(now) === day ? now - day * DAY : null);
