// What typing does, by key and without: phones put in whole words, and often don't say which key it was.
import {
  useEffect,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type CompositionEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useLatest } from "../internal/ref";
import type { Suggestions } from "./use-suggestions";
import type { Tags } from "./use-tags";

/** A held key on a phone's keyboard erases faster than this (ms). Nobody taps so fast. */
const HELD = 100;

interface Options {
  input: RefObject<HTMLInputElement | null>;
  box: RefObject<HTMLElement | null>;
  tags: Tags;
  list: Suggestions;
  separators: readonly string[];
}

const kindOf = (type: string | undefined, isComposing: boolean): string | null => {
  if (isComposing) return "word";
  if (type === "insertText") return "type";
  return type === "deleteContentBackward" || type === "deleteContentForward" ? "erase" : null;
};

/** Which way an undoing key goes, if it is one. */
export function undoes(event: KeyboardEvent): "back" | "on" | null {
  if (event.altKey || !(event.ctrlKey || event.metaKey)) return null;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "on" : "back";
  return key === "y" && event.ctrlKey ? "on" : null;
}

export const isRtl = (el: Element): boolean => getComputedStyle(el).direction === "rtl";

export function useLine({ input, box, tags, list, separators }: Options) {
  const { line, gap, marked } = tags;
  /** Where the caret stood before the browser changed anything. */
  const stood = useRef<number | null>(null);
  /** The text as a word began to be composed in it. */
  const began = useRef<string | null>(null);

  /** Marks the tag beside the caret, or removes it if it's marked. */
  const erase = (way: "back" | "on"): boolean => {
    const beside = way === "back" ? gap - 1 : gap;
    if (line.editing !== null || beside < 0 || beside >= tags.tags.length) return false;
    if (marked === beside) tags.remove(beside);
    else tags.mark(beside);
    return true;
  };
  const isAt = (el: HTMLInputElement, at: number): boolean => el.selectionStart === at && el.selectionEnd === at;

  const now = useLatest({ erase, go: tags.go, isFixed: tags.isFixed });
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    let last = 0;
    // React's own onBeforeInput is something else.
    const onBefore = (event: InputEvent): void => {
      stood.current = el.selectionStart;
      const way = { historyUndo: "back", historyRedo: "on" }[event.inputType] as "back" | "on" | undefined;
      if (way) {
        event.preventDefault();
        now.current.go(way);
      }
      if (event.inputType !== "deleteContentBackward") return;
      const isHeld = event.timeStamp - last < HELD;
      last = event.timeStamp;
      // A key that has a name was heard as one already.
      if (el.selectionEnd !== 0 || now.current.isFixed || isHeld) return;
      if (now.current.erase("back")) event.preventDefault();
    };
    el.addEventListener("beforeinput", onBefore);
    return () => el.removeEventListener("beforeinput", onBefore);
  }, [input, now]);

  const typed = (el: HTMLInputElement, kind: string | null, since?: string): void => {
    const at = el.selectionStart ?? el.value.length;
    tags.type(el.value, kind, stood.current ?? at, at, since);
    stood.current = null;
    if (el.value) list.open("typed");
    else list.close();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const { key, currentTarget: el } = event;
    // The key that ends a composition belongs to it. Safari ends it first, but still says 229.
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- nothing else tells Safari's from a plain Enter
    if (event.nativeEvent.isComposing || event.keyCode === 229 || tags.isFixed) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const erases = key === "Backspace" ? "back" : key === "Delete" ? "on" : null;
    if (!erases && marked !== null && key !== "Shift") tags.unmark();
    const hasText = line.text.trim() !== "" || line.editing !== null;

    if (erases) {
      if (!isAt(el, erases === "back" ? 0 : el.value.length)) return;
      // Held down, it stops at the first tag.
      if (!event.repeat && !erase(erases)) return;
    } else if (!event.shiftKey && list.walk(key)) {
      // It went there.
    } else if (key === "Enter" && list.active >= 0) {
      tags.pick(list.rows[list.active]);
      list.close();
    } else if ((key === "Tab" && !event.shiftKey) || (key !== "Tab" && separators.includes(key) && key.length > 1)) {
      // What was turned away is left with the next Tab, or nobody could get out.
      if (!hasText || (key === "Tab" && tags.refusal !== null)) return;
      tags.finish();
      list.close();
    } else if (key === "Escape") {
      if (list.isOpen) list.close();
      else if (line.editing !== null) tags.cancel();
      else if (marked === null && (line.text || line.at === null)) return;
      else tags.goTo(null);
      event.stopPropagation(); // a dialog around it stays open
    } else if ((key === "ArrowLeft" || key === "ArrowRight") && !event.shiftKey) {
      const isBack = (key === "ArrowLeft") !== isRtl(el);
      const all = Array.from(box.current?.querySelectorAll<HTMLElement>(".anwyn-tag-words") ?? []);
      const next = isBack ? (gap > 0 ? all.at(gap - 1) : undefined) : all.at(gap);
      if (!next || !isAt(el, isBack ? 0 : el.value.length)) return;
      list.close();
      next.focus();
    } else return;
    event.preventDefault();
  };

  return {
    onKeyDown,
    onChange: (event: ChangeEvent<HTMLInputElement>): void => {
      const { isComposing = false, inputType } = event.nativeEvent as Partial<InputEvent>;
      typed(event.currentTarget, kindOf(inputType, isComposing));
    },
    onCompositionStart: (event: CompositionEvent<HTMLInputElement>): void => {
      began.current = event.currentTarget.value;
    },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement>): void => {
      const since = began.current;
      began.current = null;
      if (since !== null) typed(event.currentTarget, "composed", since);
    },
    onPaste: (event: ClipboardEvent<HTMLInputElement>): void => {
      if (tags.isFixed) return;
      const el = event.currentTarget;
      const text = event.clipboardData.getData("text/plain");
      if (tags.paste(text, el.selectionStart ?? 0, el.selectionEnd ?? 0)) event.preventDefault();
    },
  };
}
