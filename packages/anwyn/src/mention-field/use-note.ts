// The text and its names. The browser does the editing, as in any text area; this finds out what became of the names.
import { useEffect, useRef, useState, type RefObject } from "react";
import { useFormValue, type Held } from "../internal/form-value";
import { enter } from "../internal/native-event";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { apply, editOf, mention, nameBeside, read, touched, write, type Note, type Placed } from "./note";
import { pastOf } from "./past";
import type { MentionFieldProps } from "./types";

/** The erasing keys, by what the browser calls what they do. Phones don't always say which key it was. */
const ERASES: Record<string, "back" | "on" | undefined> = {
  deleteContentBackward: "back",
  deleteWordBackward: "back",
  deleteContentForward: "on",
  deleteWordForward: "on",
};

const WAYS: Record<string, "back" | "on" | undefined> = { historyUndo: "back", historyRedo: "on" };

interface Options extends Pick<MentionFieldProps, "value" | "defaultValue" | "onValueChange"> {
  area: RefObject<HTMLTextAreaElement | null>;
  triggers: readonly string[];
}

interface Notes {
  note: Note;
  held: Held;
  /** Takes in what the browser made of the text. */
  take: (el: HTMLTextAreaElement, inputType: string | undefined) => Note;
  /** The names in what's about to be pasted or dropped. They're put in once the browser has put in the text. */
  expect: (names: readonly Placed[], text: string) => void;
  /** The name that there was no room for. */
  unfit: string | null;
  /** Writes a name where the text from `start` to `end` is, as if it had been typed. */
  put: (start: number, end: number, name: Pick<Placed, "trigger" | "id" | "name">) => void;
}

/** Types over a part of the text. The browser's own way is the only one that its undo knows of. */
export function typeOver(el: HTMLTextAreaElement, start: number, end: number, text: string): void {
  const now = el.value.slice(0, start) + text + el.value.slice(end);
  el.focus({ preventScroll: true });
  el.setSelectionRange(start, end);
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- nothing else writes in a field and can be undone
  if ("execCommand" in document && document.execCommand(text ? "insertText" : "delete", false, text)) return;
  enter(el, now);
  el.setSelectionRange(start + text.length, start + text.length);
}

/** Gives the field its text again, and the caret its place. */
function putBack(el: HTMLTextAreaElement, text: string, [start, end]: [number, number]): void {
  el.value = text;
  if (el === document.activeElement) el.setSelectionRange(start, end);
}

export function useNote({ area, value: given, defaultValue = "", onValueChange, triggers }: Options): Notes {
  const [own, setOwn] = useState(() => read(given ?? defaultValue, triggers));
  const isMine = given === undefined || write(own, triggers) === given;
  const note = isMine ? own : read(given, triggers);
  const [last, setLast] = useState(given);
  if (given !== last) {
    setLast(given);
    if (!isMine) setOwn(note);
  }

  const [past] = useState(pastOf);
  /** What was selected before the browser changed anything. */
  const stood = useRef<[number, number]>([0, 0]);
  /** What the app was last asked to take, and where the caret is in that. */
  const asked = useRef<{ text: string; caret: number } | null>(null);
  /** The name being written now. */
  const adding = useRef<Placed | null>(null);
  const coming = useRef<{ names: readonly Placed[]; text: string; isLate?: boolean } | null>(null);
  const [unfit, setUnfit] = useState<string | null>(null);
  const now = useLatest({ note, defaultValue, triggers, onValueChange });

  const set = (next: Note): void => {
    setOwn(next);
    onValueChange?.(
      write(next, triggers),
      next.names.map(({ trigger, id, name }) => ({ trigger, id, name })),
    );
  };
  const { ask, held } = useFormValue([write(note, triggers)], ([value]) => set(read(value, triggers)));

  const take: Notes["take"] = (el, inputType) => {
    const was = now.current.note;
    if (el.value === was.text) return was;
    const edit = editOf(was.text, el.value, el.selectionEnd);
    const way = WAYS[inputType ?? ""];
    const old = way && past.find(el.value, way);
    const half = touched(was.names, edit).at(0);
    if (!old && half && edit.text === "" && edit.end - edit.start === 1 && !way) {
      // A phone that can't be stopped has bitten off a letter. Put it back, and mark all of the name instead.
      putBack(el, was.text, [half.start, half.end]);
      return was;
    }
    let next = old ?? apply(was, edit);
    if (adding.current) next = mention(next, adding.current);
    if (
      coming.current &&
      (coming.current.isLate || inputType === "insertFromPaste" || inputType === "insertFromDrop")
    ) {
      const { names, text } = coming.current;
      // What was dropped is left selected, and what was pasted has the caret after it.
      const from = el.selectionEnd - text.length;
      if (el.value.slice(Math.max(0, from), el.selectionEnd) === text) {
        next = names.reduce(
          (all, name) => mention(all, { ...name, start: name.start + from, end: name.end + from }),
          next,
        );
      }
      coming.current = null;
    }
    setUnfit(null);
    if (!old) past.add(was, next);
    // Dragged away from here: the browser is about to put it down, and the selection says where.
    asked.current = inputType === "deleteByDrag" ? null : { text: next.text, caret: el.selectionStart };
    ask([write(next, triggers)]);
    set(next);
    return next;
  };

  // An app may keep the value as it was, or take it later. React then puts the caret at the end.
  useIsoLayoutEffect(() => {
    const [el, wish] = [area.current, asked.current];
    if (!el || !wish) return;
    const isTaken = wish.text === note.text;
    if (isTaken) asked.current = null;
    if (el !== document.activeElement) return;
    const caret = wish.text.length === note.text.length ? wish.caret : null;
    if (caret === null) el.setSelectionRange(...stood.current);
    else if (el.selectionStart !== caret) el.setSelectionRange(caret, caret);
  }, [area, note.text, own]);

  const reset = useLatest(() => {
    past.clear();
    setUnfit(null);
    const start = read(defaultValue, triggers);
    if (write(start, triggers) !== write(note, triggers)) set(start);
  });
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    // React's own onBeforeInput is something else.
    const onBefore = (event: InputEvent): void => {
      const { selectionStart: start, selectionEnd: end } = el;
      stood.current = [start, end];
      const way = ERASES[event.inputType];
      if (!way || start !== end || !event.cancelable) return;
      const name = nameBeside(now.current.note.names, start, way);
      if (!name) return;
      event.preventDefault();
      el.setSelectionRange(name.start, name.end);
    };
    // Safari takes what's dragged from the other field, says that it's here, and it isn't. React doesn't hear of that.
    const onInput = (event: Event): void => {
      const lost = coming.current;
      if (!lost || (event as InputEvent).inputType !== "insertFromDrop" || el.value !== now.current.note.text) return;
      lost.isLate = true;
      const [start, end] = stood.current;
      setTimeout(() => {
        typeOver(el, start, end, lost.text);
        el.setSelectionRange(start, start + lost.text.length);
      });
    };
    const onReset = (event: Event): void => {
      if (event.target === el.form && !event.defaultPrevented) reset.current();
    };
    el.addEventListener("beforeinput", onBefore);
    el.addEventListener("input", onInput);
    document.addEventListener("reset", onReset);
    return () => {
      el.removeEventListener("beforeinput", onBefore);
      el.removeEventListener("input", onInput);
      document.removeEventListener("reset", onReset);
    };
  }, [area, now, reset]);

  return {
    note,
    held,
    take,
    unfit,
    expect: (names, text) => {
      coming.current = text ? { names, text } : null;
    },
    put: (start, end, { trigger, id, name }) => {
      const el = area.current;
      if (!el) return;
      const text = trigger + name;
      const after = el.value.slice(end, end + 1);
      const room = el.maxLength < 0 ? Infinity : el.maxLength - (el.value.length - (end - start));
      if (text.length > room) {
        setUnfit(name);
        return;
      }
      const isSpaced = /[^\S\n]|\p{P}/u.test(after) || text.length === room;
      adding.current = { trigger, id, name, start, end: start + text.length };
      typeOver(el, start, end, isSpaced ? text : `${text} `);
      adding.current = null;
      if (after === " ") el.setSelectionRange(start + text.length + 1, start + text.length + 1);
    },
  };
}
