// What is given. The radios are the truth of it: everything that changes it goes through a click on one of them, so a
// form hears of it as it does of any other field.
import { useEffect, useRef, useState, type RefObject } from "react";
import { tell } from "../internal/native-event";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { toStep } from "./steps";
import type { RatingProps } from "./types";

/** Past React, which then finds it changed when it hears of the click. */
function uncheck(radio: HTMLInputElement): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "checked")?.set?.call(radio, false);
}

interface Options extends Pick<RatingProps, "value" | "defaultValue" | "onValueChange"> {
  stars: RefObject<HTMLElement | null>;
  max: number;
  half: boolean;
}

interface Given {
  given: number | null;
  /** Before React hears of a click on `step`: a press on the one that's given takes it back. */
  press: (radio: HTMLInputElement, step: number) => void;
  change: (radio: HTMLInputElement, step: number) => void;
}

export function useRating({ stars, value, defaultValue, onValueChange, max, half }: Options): Given {
  const [own, setOwn] = useState(defaultValue ?? null);
  const given = toStep(value === undefined ? own : value, max, half);
  const start = value === undefined ? toStep(defaultValue, max, half) : given;

  const put = (next: number | null): void => {
    setOwn(next);
    onValueChange?.(next);
  };
  const latest = useLatest({ given, put, back: () => setOwn(defaultValue ?? null) });

  // A browser says nothing of a radio that was taken back, so it's said here, once it's true.
  const taken = useRef<HTMLInputElement | null>(null);
  useIsoLayoutEffect(() => {
    const radio = taken.current;
    taken.current = null;
    if (given !== null || !radio) return;
    tell(radio, "input");
    tell(radio, "change");
  }, [given]);

  // A reset ticks whichever radio has the attribute.
  useIsoLayoutEffect(() => {
    for (const radio of stars.current?.querySelectorAll("input") ?? []) {
      radio.defaultChecked = Number(radio.value) === start;
    }
  }, [stars, start, max, half]);

  useEffect(() => {
    const radios = [...(stars.current?.querySelectorAll("input") ?? [])];
    // One pressed before the script had come.
    const early = radios.find((radio) => radio.checked);
    if (early && Number(early.value) !== latest.current.given) latest.current.put(Number(early.value));

    const form = radios.at(0)?.form;
    const reset = (): void => latest.current.back();
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [stars, latest]);

  return {
    given,
    press: (radio, step) => {
      if (step === given) uncheck(radio);
    },
    change: (radio, step) => {
      taken.current = radio.checked ? null : radio;
      put(radio.checked ? step : null);
    },
  };
}
