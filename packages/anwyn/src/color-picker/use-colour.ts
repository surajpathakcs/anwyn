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
}

export interface ColourState {
  colour: Hsva;
  text: string;
  /** Changes some of it, while a hand is still at it. */
  change: (part: Partial<Hsva>) => void;
  /** The hand has let go. */
  commit: () => void;
  /** Goes back to the colour from before the hand came. */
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
  const adopt = (given: string | undefined, last: Hsva): Shown => {
    if (given === "" && clears) return { colour: last, text: "" };
    const read = given === undefined ? DEFAULT : parse(given);
    if (!read) warnOnce(`color-${given ?? ""}`, `ColorPicker can't read the colour "${given ?? ""}".`);
    const colour = keepHue(read ?? DEFAULT, last);
    // The same colour, written another way or rounded: the thumbs stay exactly where they are.
    return { colour: spell(colour) === spell(last) ? last : colour, text: given ?? spell(colour) };
  };

  const [shown, setShown] = useState(() => adopt(value ?? defaultValue, DEFAULT));
  if (value !== undefined && value !== shown.text) setShown(adopt(value, shown.colour));
  // The hand's own, until the app has answered.
  const live = useRef(shown);
  useIsoLayoutEffect(() => {
    live.current = shown;
  });
  const colour = useMemo(() => (alpha ? shown.colour : { ...shown.colour, a: 1 }), [shown.colour, alpha]);
  const text = shown.text === "" ? "" : spell(colour);

  /** What it was when the hand came. The form isn't told until it has gone. */
  const before = useRef<Shown | null>(null);
  const [grip, setGrip] = useState<string | null>(null);
  const latest = useLatest(options);

  const put = (next: Shown): void => {
    const last = live.current;
    live.current = next;
    setShown(next);
    if (next.text !== last.text) latest.current.onValueChange?.(next.text);
  };
  const { ask, held } = useFormValue([grip ?? text], ([next]) => {
    const read = parse(next);
    if (read ?? (next === "" && clears))
      put(read ? { colour: read, text: spell(read) } : { ...live.current, text: "" });
  });

  const commit = (): void => {
    const from = before.current;
    if (!from) return;
    before.current = null;
    setGrip(null);
    if (from.text === live.current.text) return;
    ask([live.current.text]);
    latest.current.onValueCommitted?.(live.current.text);
  };
  const begin = (): void => {
    if (before.current) return;
    before.current = live.current;
    setGrip(live.current.text === "" ? "" : spell(live.current.colour));
  };

  const initial = useLatest(() => put(adopt(defaultValue, DEFAULT)));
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
    held,
    change: (part) => {
      begin();
      const next = { ...live.current.colour, ...part };
      put({ colour: next, text: spell(next) });
    },
    commit,
    undo: () => {
      if (before.current) put(before.current);
      before.current = null;
      setGrip(null);
    },
    // At once, so the form's value is right if this same key press sends the form.
    choose: (next) =>
      flushSync(() => {
        begin();
        const kept = next && keepHue(next, live.current.colour);
        put(kept ? { colour: kept, text: spell(kept) } : { ...live.current, text: "" });
        commit();
      }),
  };
}
