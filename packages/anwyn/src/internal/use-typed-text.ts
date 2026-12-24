// A real text field that shows more than was typed. The piece says what an edit does and how the result is written;
// this finds out what was edited, and puts the caret back among the characters typed.
import {
  useEffect,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type CompositionEvent,
  type DragEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useIsoLayoutEffect, useLatest } from "./ref";
import {
  caretOf,
  countBefore,
  editOf,
  noPast,
  remember,
  travel,
  type Edit,
  type Erased,
  type Past,
  type Written,
} from "./typed-text";

interface Options<T> {
  written: Written;
  /** All that has to come back when an edit is undone. */
  state: T;
  /** Takes an edit in, and says how many typed characters the caret then stands after. */
  onEdit: (edit: Edit) => number;
  onRestore: (state: T) => void;
  /** The form it's in goes back to how it started. */
  onReset: () => void;
}

interface Range {
  start: number;
  end: number;
}

interface TypedText {
  /** What the field shows. */
  text: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => void;
  onDragEnd: (event: DragEvent<HTMLInputElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

/** By letter, by word or by line: deleteWordForward and the like. */
const erasedBy = (type = ""): Erased =>
  /^delete\w+Backward$/.test(type) ? "back" : /^delete\w+Forward$/.test(type) ? "forward" : null;

/** Not letters yet, but the way to some: か on the way to 蚊. Phones compose plain words too, and those count at once. */
const isOnTheWay = (text: string): boolean => /[^\p{ASCII}]/u.test(text);

/** Edits of one kind, one after the other, are undone together. */
function kindOf({ start, end, text }: Edit, isRange: boolean): string | null {
  if (isRange) return null;
  if (text.length === 1 && start === end) return "type";
  return text === "" && end - start === 1 ? "erase" : null;
}

/** The edit, when what was selected is known: whatever came took its place, even if it begins as that did. */
function editOver(was: Written, now: string, { start, end }: Range): Edit | null {
  const rest = was.text.slice(end);
  const text = now.slice(start, now.length - rest.length);
  if (now !== was.text.slice(0, start) + text + rest) return null;
  const first = countBefore(was, start);
  return { start: first, end: Math.max(first, was.from.filter((at) => at < end).length), text };
}

function show(el: HTMLInputElement, text: string, caret: number): void {
  // An app may have kept its value as it was. React puts that back later, and the caret would go to the end.
  if (el.value !== text) el.value = text;
  // Safari gives the focus to a field whose caret is moved.
  if (el === document.activeElement) el.setSelectionRange(caret, caret);
}

export function useTypedText<T>(input: RefObject<HTMLInputElement | null>, options: Options<T>): TypedText {
  const { written } = options;
  const now = useLatest(options);
  /** What the browser has in the field, while it mustn't be written over. */
  const [draft, setDraft] = useState<string | null>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  /** How many typed characters the caret is to stand after, once the field is written. */
  const caret = useRef<number | null>(null);
  const past = useRef<Past<T>>(noPast);
  /** What was selected as the edit began. */
  const selected = useRef<Range | null>(null);
  const text = draft ?? written.text;

  useIsoLayoutEffect(() => {
    const el = input.current;
    const count = caret.current;
    if (!el || count === null) return;
    caret.current = null;
    show(el, text, caretOf(written, count));
  });

  const take = (el: HTMLInputElement, type: string | undefined, composing?: "still" | "done"): void => {
    const isComposing = composing === "still";
    const { written, state, onEdit } = now.current;
    // A value nobody typed, as when the browser fills it in, comes without a word of what was selected.
    const isGiven = !composing && (type === undefined || type === "insertReplacementText");
    const from = selected.current ?? (isGiven ? { start: 0, end: written.text.length } : null);
    selected.current = null;
    // Written over while it's being composed, a word comes again whole behind what's there.
    setDraft(isComposing ? el.value : null);
    if (el.value === written.text) return;
    const isRange = from !== null && from.start !== from.end;
    const edit =
      (isRange && !composing ? editOver(written, el.value, from) : null) ??
      editOf(written, el.value, el.selectionStart ?? el.value.length, isRange ? null : erasedBy(type));
    const isWord = composing !== undefined && past.current.run?.kind === "word";
    const at = isWord ? past.current.run?.caret : from && !isRange ? countBefore(written, from.start) : undefined;
    const count = onEdit(edit);
    past.current = remember(
      past.current,
      { state, caret: at ?? edit.end },
      // Writing the word with our marks in it is no edit of its own.
      isComposing || isWord ? "word" : kindOf(edit, isRange),
      count,
    );
    if (composing === "done") past.current = { ...past.current, run: null };
    if (isComposing) return;
    caret.current = count;
    redraw();
  };

  const go = (way: "back" | "on"): void => {
    const el = input.current;
    if (!el || el.readOnly || el.disabled) return;
    const { state, written, onRestore } = now.current;
    const step = travel(past.current, { state, caret: countBefore(written, el.selectionStart ?? 0) }, way);
    if (!step) return;
    past.current = step.past;
    caret.current = step.to.caret;
    setDraft(null);
    onRestore(step.to.state);
    redraw();
  };

  const verbs = useLatest({ go });
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    // React's own onBeforeInput is something else.
    const onBefore = (event: InputEvent): void => {
      selected.current = { start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 };
      const way = { historyUndo: "back", historyRedo: "on" }[event.inputType] as "back" | "on" | undefined;
      if (!way) return;
      event.preventDefault();
      verbs.current.go(way);
    };
    const onReset = (event: Event): void => {
      if (event.target !== el.form || event.defaultPrevented) return;
      past.current = noPast;
      setDraft(null);
      now.current.onReset();
    };
    el.addEventListener("beforeinput", onBefore);
    document.addEventListener("reset", onReset);
    return () => {
      el.removeEventListener("beforeinput", onBefore);
      document.removeEventListener("reset", onReset);
    };
  }, [input, now, verbs]);

  return {
    text,
    onChange: (event) => {
      const el = event.currentTarget;
      const { isComposing, inputType } = event.nativeEvent as Partial<InputEvent>;
      // Dragged from one place in it to another: the browser has yet to put it down.
      const isHeld = (isComposing === true && isOnTheWay(el.value)) || inputType === "deleteByDrag";
      if (isHeld) setDraft(el.value);
      else take(el, inputType, isComposing === true ? "still" : undefined);
    },
    onCompositionEnd: (event) => take(event.currentTarget, undefined, "done"),
    onDragEnd: (event) => take(event.currentTarget, "deleteByDrag"),
    onKeyDown: (event) => {
      if (event.altKey || !(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      const way = key === "z" ? (event.shiftKey ? "on" : "back") : key === "y" && event.ctrlKey ? "on" : null;
      if (!way) return;
      event.preventDefault();
      go(way);
    },
  };
}
