import { useRef, useState, type ReactElement } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import type { Clock } from "./clock";
import { nearest } from "./time";
import type { TimeLabels } from "./types";
import { useRest } from "./use-rest";
import { Wheel } from "./wheel";

interface WheelsProps {
  id: string;
  times: readonly number[];
  clock: Clock;
  labels: TimeLabels;
  start: number;
  /** There is a time already, to be left as it is if nothing is turned. */
  held: boolean;
  onPick: (minutes: number) => void;
  onKeep: () => void;
}

/** Hours and minutes side by side, offering only times that can be chosen. */
export function Wheels({ id, times, clock, labels, start, held, onPick, onKeep }: WheelsProps): ReactElement {
  const [time, setTime] = useState(() => times[nearest(times, start)]);
  // Remembered through hours that don't have it.
  const wanted = useRef(time % 60);
  const turned = useRef(false);
  const choose = (): void => {
    turned.current = true;
  };
  const rest = useRest();
  const latest = useRef(time);
  useIsoLayoutEffect(() => {
    latest.current = time;
  });
  // Not the number going past: the one it comes to rest on.
  const done = (button: HTMLElement): void =>
    rest.then(() => {
      // Closed some other way while we waited.
      if (button.closest("[data-anwyn-leaving]")) return;
      if (held && !turned.current) onKeep();
      else onPick(latest.current);
    });
  const hour = Math.floor(time / 60);
  const half = hour < 12 ? 0 : 1;

  const allHours = [...new Set(times.map((at) => Math.floor(at / 60)))];
  const hours = clock.hour12 ? allHours.filter((h) => (h < 12 ? 0 : 1) === half) : allHours;
  const minutes = times.filter((at) => Math.floor(at / 60) === hour);

  const toHour = (to: number): void => {
    choose();
    const theirs = times.filter((at) => Math.floor(at / 60) === to);
    setTime(theirs[nearest(theirs, to * 60 + wanted.current)]);
  };

  return (
    <>
      <div className="anwyn-time-wheels" dir="ltr">
        <Wheel
          id={`${id}-h`}
          label={labels.hours}
          first
          onStir={rest.stir}
          onChoose={choose}
          items={hours.map((h) => ({ key: h, text: clock.hour(h) }))}
          at={hours.indexOf(hour)}
          onAt={(at) => toHour(hours[at])}
        />
        <span aria-hidden="true">:</span>
        <Wheel
          id={`${id}-m`}
          label={labels.minutes}
          onStir={rest.stir}
          onChoose={choose}
          items={minutes.map((at) => ({ key: at % 60, text: String(at % 60).padStart(2, "0") }))}
          at={minutes.indexOf(time)}
          onAt={(at) => {
            choose();
            wanted.current = minutes[at] % 60;
            setTime(minutes[at]);
          }}
        />
      </div>
      {clock.hour12 ? (
        <div className="anwyn-time-periods" role="group" aria-label={labels.period}>
          {clock.periods.map((name, i) => {
            const theirs = allHours.filter((h) => (h < 12 ? 0 : 1) === i);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={half === i}
                disabled={!theirs.length}
                onClick={() => {
                  if (half === i) return;
                  toHour(
                    theirs.reduce((a, b) =>
                      Math.abs((b % 12) - (hour % 12)) < Math.abs((a % 12) - (hour % 12)) ? b : a,
                    ),
                  );
                }}
              >
                {name}
              </button>
            );
          })}
        </div>
      ) : null}
      <button type="button" className="anwyn-time-done" onClick={(event) => done(event.currentTarget)}>
        {labels.done}
      </button>
    </>
  );
}
