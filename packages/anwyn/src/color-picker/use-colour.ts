// The colour, as it's shown and as it's written, and what a visitor may do to it.
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { warnOnce } from "../internal/dev";
import { useFormValue, type Held } from "../internal/form-value";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { keepHue, type Hsva } from "./colour";
import { parse, write } from "./spelling";
import type { ColorFormat, ColorPickerProps } from "./types";

const DEFAULT: Hsva = { h: 10.909, s: 0.7202, v: 0.6588, a: 1 };

interface Shown {
  colour: Hsva;
  /** As the app has it. "" is none. */
  text: string;
  turn: number;
}

export interface ColourState {
  colour: Hsva;
  text: string;
  /** Goes up whenever the colour comes from anywhere but the typing. */
  turn: number;
  /** Changes some of it, while a hand is still at it. */
  change: (part: Partial<Hsva>) => void;
  /** Takes what is being typed, or none. The form hears of it at once, the app's onValueCommitted on `commit`. */
  type: (next: Hsva | null) => void;
  /** The hand has let go, or the typing is done. */
  commit: () => void;
  /** Goes back to the colour from before the hand or the typing came. */
  undo: () => void;
  /** Takes a whole colour at once, or none. */
  choose: (next: Hsva | null) => void;
  /** What the form knows of it. */
  held: Held;
}

type Options = Pick<ColorPickerProps, "value" | "defaultValue" | "onValueChange" | "onValueCommitted"> & {
  format: ColorFormat;
  alpha: boolean;
  /** Whether it may be empty. */
  clears: boolean;
};

export function useColour(options: Options): ColourState {
  const { value, defaultValue, format, alpha, clears } = options;
  const spell = (colour: Hsva): string => write(alpha ? colour : { ...colour, a: 1 }, format);
  const adopt = (given: string | undefined, last: Hsva): Omit<Shown, "turn"> => {
    if (given === "" && clears) return { colour: last, text: "" };
    const read = given === undefined ? DEFAULT : parse(given);
    if (!read) warnOnce(`color-${given ?? ""}`, `ColorPicker can't read the colour "${given ?? ""}".`);
    const colour = keepHue(read ?? DEFAULT, last);
    // The same colour, written another way or rounded: the thumbs stay exactly where they are.
    return { colour: spell(colour) === spell(last) ? last : colour, text: given ?? spell(colour) };
  };

  const [shown, setShown] = useState<Shown>(() => ({ ...adopt(value ?? defaultValue, DEFAULT), turn: 0 }));
  const [given, setGiven] = useState(value);
  if (value !== given) setGiven(value);
  if (value !== undefined && value !== shown.text) {
    // One that only stays what it was is an app that won't have what is typed, which may not be finished.
    setShown({ ...adopt(value, shown.colour), turn: value === given ? shown.turn : shown.turn + 1 });
  }
  // The hand's own, until the app has answered.
  const live = useRef(shown);
  useIsoLayoutEffect(() => {
    live.current = shown;
  });
  const colour = useMemo(() => (alpha ? shown.colour : { ...shown.colour, a: 1 }), [shown.colour, alpha]);
  const text = shown.text === "" ? "" : spell(colour);

  /** What it was when the hand or the typing came. */
  const before = useRef<Shown | null>(null);
  /** What the form holds while there's a hand at it. It's told once that has gone. */
  const isHeld = useRef(false);
  const [grip, setGrip] = useState<string | null>(null);
  const latest = useLatest(options);

  const letGo = (): void => {
    before.current = null;
    isHeld.current = false;
    setGrip(null);
  };
  const put = (to: Hsva | null, text = to ? spell(to) : "", typed = false): void => {
    const last = live.current;
    const next = { colour: to ?? last.colour, text, turn: typed ? last.turn : last.turn + 1 };
    live.current = next;
    setShown(next);
    if (next.text !== last.text) latest.current.onValueChange?.(next.text);
  };
  const { ask, held } = useFormValue([grip ?? text], ([next]) => {
    const read = parse(next);
    if (!read && !(next === "" && clears)) return;
    letGo();
    put(read);
  });
  /** As the form has it, which may be spelt otherwise than the app's. */
  const spelt = (): string => (live.current.text === "" ? "" : spell(live.current.colour));
  const tellForm = (): void => {
    if (spelt() !== (grip ?? text)) ask([spelt()]);
  };

  const commit = (): void => {
    const from = before.current;
    if (!from) return;
    letGo();
    tellForm();
    if (from.text === live.current.text) return;
    latest.current.onValueCommitted?.(live.current.text);
  };
  const begin = (): void => {
    before.current ??= live.current;
    if (isHeld.current) return;
    isHeld.current = true;
    setGrip(spelt());
  };

  const initial = useLatest(() => {
    const first = adopt(defaultValue, DEFAULT);
    letGo();
    put(first.colour, first.text);
  });
  const { ref } = held;
  useEffect(() => {
    const onReset = (event: Event): void => {
      if (event.target === ref.current?.form && !event.defaultPrevented) initial.current();
    };
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  }, [initial, ref]);

  return {
    colour,
    text,
    turn: shown.turn,
    held,
    change: (part) => {
      begin();
      put({ ...live.current.colour, ...part });
    },
    type: (next) => {
      before.current ??= live.current;
      put(next && keepHue(next, live.current.colour), undefined, true);
      tellForm();
    },
    commit,
    undo: () => {
      const from = before.current;
      if (!from) return;
      letGo();
      put(from.colour, from.text);
      tellForm();
    },
    // At once, so the form's value is right if this same key press sends the form.
    choose: (next) =>
      flushSync(() => {
        begin();
        put(next && keepHue(next, live.current.colour));
        commit();
      }),
  };
}
