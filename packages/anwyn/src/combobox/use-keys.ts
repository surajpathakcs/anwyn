// What the keys do while the input has the focus.
import type { KeyboardEvent } from "react";
import { step } from "./rows";
import type { Combo } from "./use-combobox";

const PAGE = 8;
const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: PAGE, PageUp: -PAGE };

interface Given {
  multiple: boolean;
  values: readonly string[];
  disabled: boolean;
}

export function useKeys(combo: Combo, { multiple, values, disabled }: Given) {
  const { box, words, chosen, rows, active, text, isOpen, marked } = combo;
  const { mark, point, say, write, open, close, choose, remove } = combo;

  return (event: KeyboardEvent<HTMLInputElement>): void => {
    const { key, currentTarget } = event;
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || disabled) return;
    const atStart = currentTarget.selectionStart === 0 && currentTarget.selectionEnd === 0;
    const rtl = (): boolean => getComputedStyle(currentTarget).direction === "rtl";
    const last = multiple ? values.at(-1) : undefined;
    if (key !== "Backspace") mark(null);

    if (key in STEPS) {
      if (isOpen) {
        const to = step(rows, active, STEPS[key]);
        if (to >= 0) point(rows[to].option.value);
      } else if (key === "ArrowDown" || key === "ArrowUp") {
        open();
        const from = rows.find((row) => row.chosen && !multiple) ?? rows.find((row) => !row.disabled);
        point(from?.option.value ?? null);
      } else return;
    } else if (key === "Enter") {
      if (!isOpen) return;
      choose(active);
    } else if (key === "Escape") {
      if (isOpen) close();
      else if (text) write(multiple ? null : "");
      else return;
      event.stopPropagation(); // a dialog around it stays open
    } else if (key === "Tab") {
      close();
      return;
    } else if (key === "Backspace" && last !== undefined && text === "") {
      if (marked === last) remove(last);
      else {
        mark(last);
        say(words.remove(chosen[chosen.length - 1].label));
      }
    } else if (last !== undefined && atStart && (key === "ArrowLeft" || key === "ArrowRight")) {
      if (key !== (rtl() ? "ArrowRight" : "ArrowLeft")) return;
      const buttons = box.current?.querySelectorAll<HTMLButtonElement>("[data-anwyn-tag] button");
      close();
      buttons?.[buttons.length - 1]?.focus();
    } else return;
    event.preventDefault();
  };
}
