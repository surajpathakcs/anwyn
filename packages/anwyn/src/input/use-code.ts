import { useState, type ComponentPropsWithRef, type RefObject } from "react";
import { clamp } from "../internal/math";
import { enter } from "../internal/native-event";
import { useIsoLayoutEffect } from "../internal/ref";
import { clean, firstChange, hold, moveCaret, paste, type Range } from "./digits";
import type { CodeInputProps } from "./types";

type Handlers = Required<
  Pick<
    ComponentPropsWithRef<"input">,
    "onChange" | "onBeforeInput" | "onPaste" | "onKeyDown" | "onMouseDown" | "onSelect" | "onFocus" | "onBlur"
  >
>;

interface Code {
  code: string;
  /** What is held in the field, or null while it has no focus. */
  range: Range | null;
  /** Where the last change began, so a paste can ripple on from there. */
  from: number;
  on: Handlers;
}

/** The digits, and a selection that always holds one cell, kept in step with the real input. */
export function useCode(
  input: RefObject<HTMLInputElement | null>,
  length: number,
  {
    value,
    defaultValue = "",
    onValueChange,
    onComplete,
  }: Pick<CodeInputProps, "value" | "defaultValue" | "onValueChange" | "onComplete">,
): Code {
  const [own, setOwn] = useState(defaultValue);
  const [range, setRange] = useState<Range | null>(null);
  const [from, setFrom] = useState(0);
  const code = clean(value ?? own, length);

  useIsoLayoutEffect(() => {
    const el = input.current;
    if (!el || !range || (el.selectionStart === range[0] && el.selectionEnd === range[1])) return;
    el.setSelectionRange(...range);
  }, [input, range, code]);

  const put = (next: string, at: number): void => {
    setRange(hold(at, at, next.length));
    if (next === code) return;
    setFrom(firstChange(code, next));
    setOwn(next);
    onValueChange?.(next);
    if (next.length === length) onComplete?.(next);
  };

  const on: Handlers = {
    onChange: (event) => {
      const { value: raw, selectionStart } = event.currentTarget;
      const next = clean(raw, length);
      const at = clean(raw.slice(0, selectionStart ?? raw.length), length).length;
      const { inputType } = event.nativeEvent as InputEvent;
      // Backspace in the middle goes on to the digit before, not to the one that slid into its place.
      put(next, inputType === "deleteContentBackward" && at < next.length ? Math.max(0, at - 1) : at);
    },
    // A letter would otherwise wipe out the digit it was typed over.
    onBeforeInput: (event) => {
      const { data } = event as unknown as { data?: string | null };
      if (data && !clean(data, length)) event.preventDefault();
    },
    onPaste: (event) => {
      event.preventDefault();
      if (event.currentTarget.readOnly) return;
      const text = event.clipboardData.getData("text");
      if (!clean(text, length)) return;
      const next = paste(code, text, range ?? [code.length, code.length], length);
      // Written into the input, so that a form hears of it as it does of typing.
      if (next.code !== code) enter(event.currentTarget, next.code);
      setRange(hold(next.at, next.at, next.code.length));
    },
    onKeyDown: (event) => {
      if (!range || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
      const at = moveCaret(event.key, range[0], code.length);
      if (at === null) return;
      event.preventDefault();
      setRange(hold(at, at, code.length));
    },
    onMouseDown: (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const box = event.currentTarget.getBoundingClientRect();
      const cell = clamp(Math.floor(((event.clientX - box.left) / box.width) * length), 0, code.length);
      event.currentTarget.focus();
      setRange(hold(cell, cell, code.length));
    },
    onSelect: (event) => {
      const { selectionStart, selectionEnd } = event.currentTarget;
      if (!range || selectionStart === null || selectionEnd === null) return;
      const next = hold(selectionStart, selectionEnd, code.length);
      if (next[0] !== range[0] || next[1] !== range[1]) setRange(next);
    },
    onFocus: () => setRange([code.length, code.length]),
    onBlur: () => setRange(null),
  };
  return { code, range, from, on };
}
