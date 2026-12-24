// The tags, the line that's typed in, and the verbs that change them.
import { useEffect, useRef, useState, type RefObject } from "react";
import { useFormValue } from "../internal/form-value";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { refuse } from "../internal/refuse";
import { noPast, remember, travel, type Past } from "../internal/typed-text";
import { nameAll, rename, sameTags } from "./ids";
import { createMotion, type Motion } from "./motion";
import { countMarks, cut, marksOf, pastedMarksOf, sort } from "./sort";
import type { TagFieldLabels, TagFieldProps } from "./types";

/** What's being typed, and where among the tags. */
interface Line {
  text: string;
  /** How many tags are before it. Null: all of them, however many there are. */
  at: number | null;
  /** The tag being changed. The line stands in its place. */
  editing: number | null;
  /** What keeps pasted pieces apart that were turned away, if none of the separators can. */
  mark?: string;
}
const BLANK: Line = { text: "", at: null, editing: null };

/** All that comes back when a step is undone. */
interface State {
  tags: readonly string[];
  line: Line;
}

/** Where the focus goes once the page shows what was done. */
type Aim = { tag: number } | { from: number; to: number };

interface Options extends Pick<
  TagFieldProps,
  "value" | "defaultValue" | "onValueChange" | "max" | "check" | "duplicates" | "required"
> {
  separators: readonly string[];
  /** Disabled or read-only. */
  isFixed: boolean;
  labels: TagFieldLabels;
}

export interface Places {
  box: RefObject<HTMLDivElement | null>;
  input: RefObject<HTMLInputElement | null>;
  leaving: RefObject<HTMLSpanElement | null>;
}

const NONE: readonly string[] = [];

export function useTags({ box, input, leaving }: Places, options: Options) {
  const { value, defaultValue = NONE, onValueChange, max, check, duplicates = false, separators } = options;
  const { required = false, isFixed, labels } = options;
  const [own, setOwn] = useState(defaultValue);
  const tags = value ?? own;
  const [named, setNamed] = useState(() => nameAll(tags));
  const [line, setLine] = useState(BLANK);
  /** What was asked for, until it's there. Typed words are let go only then: an app may not take them. */
  const [asked, setAsked] = useState<{ tags: readonly string[]; line: Line; say: string } | null>(null);
  const [seen, setSeen] = useState(asked);
  /** The tag that Backspace or Delete would take next. */
  const [marked, setMarked] = useState<number | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [said, setSaid] = useState({ text: "", count: 0 });
  const [past, setPast] = useState<Past<State>>(noPast);
  const [beforeEdit, setBeforeEdit] = useState<Past<State>>(noPast);
  const aim = useRef<Aim | null>(null);
  const motion = useRef<Motion | null>(null);

  const say = (text: string): void => setSaid((was) => ({ text, count: was.count + 1 }));

  // An answer comes at once, and may be other than was asked for: in capitals, say. One that's late has to be the same.
  const isNew = asked !== seen;
  if (isNew) setSeen(asked);
  if (!sameTags(named.tags, tags)) {
    const next = rename(named, tags);
    setNamed(next);
    setMarked(null);
    setAsked(null);
    if (asked && (isNew || sameTags(asked.tags, tags))) {
      setLine(asked.line);
      say(asked.say);
    } else {
      // The app has put others in their place. What was done to the old ones is no longer theirs to undo.
      setPast(noPast);
      setBeforeEdit(noPast);
      const editing = line.editing === null ? -1 : next.ids.indexOf(named.ids[line.editing]);
      if (editing >= 0) setLine({ ...line, editing });
      else setLine(line.editing === null ? { ...line, at: null } : BLANK);
    }
  }

  const gap = Math.min(line.editing ?? line.at ?? tags.length, tags.length);
  const marks = marksOf(separators) + (line.mark ?? "");

  /** The words of a tag on the page. Not by counting: one that's leaving is still there, and one being changed isn't. */
  const wordsAt = (index: number): HTMLElement | null =>
    box.current?.querySelector<HTMLElement>(`[data-anwyn-id="${named.ids[index]}"] .anwyn-tag-words`) ?? null;

  useIsoLayoutEffect(() => {
    if (!box.current || !leaving.current) return;
    const mine = createMotion(box.current, leaving.current);
    motion.current = mine;
    return () => {
      mine.stop();
      motion.current = null;
    };
  }, [box, leaving]);

  useIsoLayoutEffect(() => {
    motion.current?.settle();
    // Until it's there, the words stay and the caret with them.
    if (asked) return;
    const to = aim.current;
    aim.current = null;
    if (!to) return;
    const tag = "tag" in to ? wordsAt(to.tag) : null;
    if (tag) tag.focus();
    else {
      input.current?.focus();
      if ("from" in to) input.current?.setSelectionRange(to.from, to.to);
    }
  });

  const wrong = refusal ?? (required && tags.length === 0 ? labels.required : "");
  useIsoLayoutEffect(() => {
    input.current?.setCustomValidity(wrong);
  }, [input, wrong]);

  const { ask, held } = useFormValue(tags, (found) => {
    setAsked(null);
    setOwn(found);
    onValueChange?.(found);
  });

  /** Asks for these tags, with the line as it should be once they're there. */
  const send = (next: readonly string[], after: Line, words: string): void => {
    if (sameTags(next, tags)) {
      setLine(after);
      return;
    }
    setAsked({ tags: next, line: after, say: words });
    ask(next);
    setOwn(next);
    onValueChange?.([...next]);
  };

  const caret = (): number => input.current?.selectionStart ?? line.text.length;
  /** A step of its own, to be undone. An edit is undone whole, back to the tag as it was. */
  const note = (): void => {
    const [from, was] = line.editing === null ? [past, line] : [beforeEdit, BLANK];
    const next = remember(from, { state: { tags, line: was }, caret: line.editing === null ? caret() : 0 }, null, 0);
    setPast(next);
    // If the edit goes on, this happened before it.
    setBeforeEdit(next);
  };

  /** Makes tags of these pieces where the line is, and leaves in it what can't be one, and `rest`. */
  const take = (pieces: readonly string[], rest = "", how?: { isBlur?: boolean; tail?: number; at?: number }): void => {
    const others = tags.filter((_, i) => i !== line.editing);
    const isEditing = line.editing !== null;
    const { added, twice, left, error } = sort(pieces, { tags: others, max, check, duplicates, full: labels.full });
    const start = how?.at ?? gap;
    // With nothing but keys as separators, something has to stand between them.
    const mark =
      left.length > 1 && !marks.trim() ? Array.from(",;|/").find((one) => !left.join("").includes(one)) : line.mark;
    const joint = `${(marks.trim() || (mark ?? "")).charAt(0)} `;
    const text = [...left, rest.trimStart()].filter(Boolean).join(joint);

    if (twice.length > 0) {
      const twin = tags.indexOf(twice[0]);
      if (twin >= 0) motion.current?.nod(named.ids[twin]);
      say(labels.twice(twice[0]));
    }
    if (error !== null && error === refusal) refuse(box.current);
    setRefusal(error);
    setMarked(null);
    if (!how?.isBlur) aim.current = { from: text.length - (how?.tail ?? 0), to: text.length - (how?.tail ?? 0) };
    if (isEditing && error !== null && added.length + twice.length === 0) {
      setLine({ ...line, text, mark });
      return;
    }
    const next = [...others.slice(0, start), ...added, ...others.slice(start)];
    const end = start + added.length;
    const isLast = end >= next.length || (how?.isBlur === true && text === "");
    const isAtEnd = !isEditing && how?.at === undefined && line.at === null;
    if (!sameTags(next, tags)) note();
    else if (isEditing) setPast(beforeEdit);
    if ((isEditing || how?.at !== undefined) && text === "" && !how?.isBlur)
      aim.current = { tag: Math.max(0, end - 1) };
    const words = added.length > 0 ? labels.added(added) : labels.removed(tags.filter((_, i) => i === line.editing));
    send(next, { text, at: isLast || isAtEnd ? null : end, editing: null, mark: text ? mark : undefined }, words);
  };

  const remove = (index: number, towards?: "back" | "on"): void => {
    if (isFixed || index < 0 || index >= tags.length) return;
    // The neighbour takes the focus before this one goes.
    if (towards) {
      const [before, after] = [wordsAt(index - 1), wordsAt(index + 1)];
      (towards === "back" ? (before ?? after ?? input.current) : (after ?? before ?? input.current))?.focus();
    }
    note();
    motion.current?.hold(named.ids[index]);
    const { at, editing } = line;
    const shift = (place: number | null): number | null => (place !== null && index < place ? place - 1 : place);
    send(
      tags.filter((_, i) => i !== index),
      { ...line, at: shift(at), editing: shift(editing) },
      labels.removed([tags[index]]),
    );
    setMarked(null);
  };

  const go = (way: "back" | "on"): void => {
    if (isFixed) return;
    const step = travel(past, { state: { tags, line }, caret: caret() }, way);
    if (!step) return;
    const { state, caret: at } = step.to;
    setPast(step.past);
    setRefusal(null);
    setMarked(null);
    aim.current = { from: at, to: at };
    const back = state.tags.filter((tag) => !tags.includes(tag));
    const gone = tags.filter((tag) => !state.tags.includes(tag));
    send(state.tags, state.line, back.length > 0 ? labels.added(back) : labels.removed(gone));
  };

  /** One thing at a time: something may still be in the line that couldn't be a tag. */
  const isFree = (): boolean => {
    if (!line.text.trim() && line.editing === null) return true;
    refuse(box.current);
    aim.current = { from: line.text.length, to: line.text.length };
    setLine({ ...line });
    return false;
  };

  const reset = useLatest(() => {
    setLine(BLANK);
    setPast(noPast);
    setRefusal(null);
    setMarked(null);
    setAsked(null);
    setOwn(defaultValue);
    if (!sameTags(defaultValue, tags)) onValueChange?.([...defaultValue]);
  });
  useEffect(() => {
    const onReset = (event: Event): void => {
      if (event.target === input.current?.form && !event.defaultPrevented) reset.current();
    };
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  }, [input, reset]);

  return {
    tags,
    ids: named.ids,
    line,
    gap,
    wordsAt,
    marked,
    refusal,
    said,
    held,
    isFixed,
    remove,
    go,
    /** Makes a tag of what's typed. */
    finish: (): void => take(cut(line.text, marks)),
    pick: (tag: string): void => take([tag]),
    /** The focus has left the line. */
    leave: () => {
      // Turned away already, and nothing done about it since.
      if (refusal === null && (line.text !== "" || line.editing !== null))
        take(cut(line.text, marks), "", { isBlur: true });
    },
    /** Pasted. False if it's only words, for the browser to put in. */
    paste: (text: string, from: number, to: number): boolean => {
      const all = pastedMarksOf(separators);
      if (cut(text, all).filter((piece) => piece.trim()).length < 2) return false;
      take(cut(line.text.slice(0, from) + text + line.text.slice(to), all));
      return true;
    },
    /** Pasted while a tag has the focus: tags of their own, after that one. */
    pasteAfter: (index: number, text: string): void => {
      if (isFixed || !text.trim() || !isFree()) return;
      take(cut(text, pastedMarksOf(separators)), "", { at: index + 1 });
    },
    /** What's typed is now this. `kind` tells what's undone together; `was` is where the caret stood. */
    type: (text: string, kind: string | null, was: number, now: number, since = line.text): void => {
      setRefusal(null);
      setMarked(null);
      setAsked(null);
      aim.current = null;
      if (kind !== "word" && countMarks(text, marks) > countMarks(since, marks)) {
        const pieces = cut(text, marks);
        take(pieces.slice(0, -1), pieces.at(-1), { tail: text.length - now });
        return;
      }
      if (kind === "composed" && past.run?.kind === "word") {
        // The word is all there already, and one step. The next begins another.
        setPast({ ...past, run: null });
        setLine({ ...line, text });
        return;
      }
      const from = kind === "word" && past.run?.kind === "word" ? past.run.caret : was;
      setPast(remember(past, { state: { tags, line }, caret: from }, kind, now));
      setLine({ ...line, text, mark: text ? line.mark : undefined });
    },
    /** Puts the tag's words in the line, in its place. */
    edit: (index: number): void => {
      if (isFixed || !isFree()) return;
      setBeforeEdit(past);
      setMarked(null);
      aim.current = { from: 0, to: tags[index].length };
      setLine({ text: tags[index], at: null, editing: index });
    },
    cancel: (): void => {
      if (line.editing === null) return;
      aim.current = { tag: line.editing };
      setPast(beforeEdit);
      setRefusal(null);
      setLine(BLANK);
    },
    mark: (index: number): void => {
      setMarked(index);
      say(labels.marked(tags[index]));
    },
    unmark: (): void => setMarked(null),
    /** Moves the empty line to stand after this many tags. */
    goTo: (at: number | null): void => {
      if (!line.text && line.editing === null) setLine({ ...BLANK, at: at !== null && at < tags.length ? at : null });
    },
  };
}

export type Tags = ReturnType<typeof useTags>;
