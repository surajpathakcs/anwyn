import { useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useHydrated } from "../internal/hydrated";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { parseNumber, tidy } from "./parse";
import { roll } from "./roll";
import { clamp, stepped } from "./step";
import type { NumberFieldProps } from "./types";

type Options = Pick<
  NumberFieldProps,
  "value" | "defaultValue" | "onValueChange" | "min" | "max" | "step" | "format" | "locale" | "disabled" | "readOnly"
>;

export interface NumberState {
  value: number | null;
  /** What is in the text field: what is being typed, or else the number as written. */
  text: string;
  formatted: string;
  type: (text: string) => void;
  /** Turns what was typed into the number, or goes back to the last one. */
  commit: () => void;
  /** Steps up or down. Buttons and keys roll; a drag doesn't. */
  move: (count: number, rolls: boolean) => void;
  go: (to: number) => void;
}

export function useNumber(
  input: RefObject<HTMLInputElement | null>,
  ghost: RefObject<HTMLElement | null>,
  options: Options,
): NumberState {
  const { value: given, defaultValue = null, format, locale: ownLocale } = options;
  const hydrated = useHydrated();
  // The server can't know the page's language, so the first render doesn't ask either.
  const locale = ownLocale ?? ((hydrated && document.documentElement.lang) || "en-GB");
  const [own, setOwn] = useState(defaultValue);
  const value = given === undefined ? own : given;
  const [draft, setDraft] = useState<string | null>(null);
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    setDraft(null);
  }
  const formatted = value === null ? "" : new Intl.NumberFormat(locale, format).format(value);
  const text = draft ?? formatted;

  const now = useLatest({ ...options, locale, draft, text });
  const current = useRef(value);
  useIsoLayoutEffect(() => {
    current.current = value;
  });
  const rolling = useRef<{ before: string; way: 1 | -1 } | null>(null);
  useIsoLayoutEffect(() => {
    const was = rolling.current;
    rolling.current = null;
    if (was && was.before !== text && input.current && ghost.current) {
      roll(input.current, ghost.current, was.before, was.way);
    }
  });

  const set = (next: number | null): void => {
    setDraft(null);
    if (next === current.current) return;
    if (now.current.value === undefined) {
      current.current = next;
      setOwn(next);
    }
    now.current.onValueChange?.(next);
  };
  /** The number as it stands, counting what has been typed but not yet tidied. */
  const read = (): number | null => {
    const { draft, locale, format, min, max } = now.current;
    if (draft === null) return current.current;
    const typed = parseNumber(draft, locale, format);
    if (typed === undefined) return current.current;
    return typed === null ? null : clamp(tidy(typed, locale, format), min, max);
  };
  const held = (): boolean => (now.current.disabled ?? false) || (now.current.readOnly ?? false);
  const change = (next: number, rolls: boolean): void => {
    if (held()) return;
    const from = current.current;
    if (rolls && next !== from) rolling.current = { before: now.current.text, way: next > (from ?? next - 1) ? 1 : -1 };
    set(next);
  };

  const initial = useLatest(defaultValue);
  useEffect(() => {
    const onReset = (event: Event): void => {
      if (event.target !== input.current?.form || event.defaultPrevented) return;
      set(initial.current);
    };
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  });

  return {
    value,
    text,
    formatted,
    type: setDraft,
    // At once, so the hidden input is right if this same key press sends the form.
    commit: () => {
      if (now.current.draft !== null) flushSync(() => set(read()));
    },
    move: (count, rolls) => {
      const { step = 1, min, max } = now.current;
      change(stepped(read(), count, step, min, max), rolls);
    },
    go: (to) => change(to, true),
  };
}
