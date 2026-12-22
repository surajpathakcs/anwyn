// Remembers how far each wheel has turned, so a digit rolls on from where it is.
import { useMemo, useState } from "react";
import { digitsOf, placesOf, turnTo, withLeaving, type Place } from "./places";

/** A place as drawn. `turn` is a digit's wheel: 13 shows a 3, once round. One that `arriving` opens up as it comes. */
export type Wheel = Place & { turn: number; arriving: boolean; leaving: boolean };

interface Shown {
  value: number;
  format: Intl.NumberFormat;
  wheels: Wheel[];
}

export function useWheels(value: number, format: Intl.NumberFormat) {
  const digits = useMemo(() => digitsOf(format), [format]);
  const [shown, setShown] = useState<Shown>(() => ({ value, format, wheels: start(placesOf(format, digits, value)) }));

  if (shown.value !== value || shown.format !== format) {
    const last = shown.wheels.filter((wheel) => !wheel.leaving);
    const up = value >= shown.value;
    const next = placesOf(format, digits, value).map((place): Wheel => {
      const before = last.find(({ key }) => key === place.key);
      const arriving = before?.arriving ?? true;
      if (place.kind === "mark") return { ...place, turn: 0, arriving, leaving: false };
      return { ...place, turn: turnTo(before?.turn ?? 0, place.digit, up), arriving, leaving: false };
    });
    setShown({ value, format, wheels: withLeaving(last, next) });
  }

  /** Forgets a place once it has closed up. */
  const drop = (key: string): void =>
    setShown((now) => ({ ...now, wheels: now.wheels.filter((wheel) => !(wheel.leaving && wheel.key === key)) }));

  return { digits, wheels: shown.wheels, drop };
}

const start = (places: Place[]): Wheel[] =>
  places.map((place) => ({
    ...place,
    turn: place.kind === "digit" ? place.digit : 0,
    arriving: false,
    leaving: false,
  }));
