// The list: when it opens, what the keys do in it, and what's chosen.
import { useEffect, useState, type KeyboardEvent, type RefObject, type SyntheticEvent } from "react";
import type { Box } from "../internal/place";
import { rowAfter, useSideList } from "../internal/use-side-list";
import type { Note, Placed } from "./note";
import { questionAt, type Question } from "./question";
import type { MentionFieldLabels, MentionFieldProps } from "./types";
import type { useNote } from "./use-note";
import { useOptions, type Row } from "./use-options";

/** How long typing has to stop before the number of results is said, in milliseconds. */
const PAUSE = 400;

/** Not typing: what has come from elsewhere, or has come back. */
const MOVES = /^history|^insertFrom(Paste|Drop)|^deleteBy(Cut|Drag)/;

interface Options {
  notes: ReturnType<typeof useNote>;
  triggers: MentionFieldProps["triggers"];
  labels: MentionFieldLabels;
  box: RefObject<HTMLDivElement | null>;
  panel: RefObject<HTMLDivElement | null>;
  /** Where the letter at this place in the text is on the screen. Null if it's out of sight. */
  spotOf: (at: number) => Box | null;
}

/** What the list shows. */
interface View {
  status: "none" | "loading" | "ready" | "failed";
  rows: readonly Row[];
  query: string;
}

export interface Asking extends View {
  phase: "closed" | "open" | "leaving";
  isOpen: boolean;
  /** -1: none. */
  active: number;
  said: string;
  point: (index: number) => void;
  /** Chooses a row, or searches again if that's what the row is for. */
  choose: (index: number) => void;
  close: () => void;
  /** The text has changed, and this is the caret. */
  onText: (note: Note, caret: number, inputType: string | undefined) => void;
  onSelect: (event: SyntheticEvent<HTMLTextAreaElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

const CLOSED: View = { status: "none", rows: [], query: "" };

export function useAsking({ notes, triggers, labels, box, panel, spotOf }: Options): Asking {
  const [question, setQuestion] = useState<Question | null>(null);
  /** Where the trigger is whose list was closed by hand. It stays closed until something else is asked. */
  const [quiet, setQuiet] = useState<number | null>(null);
  const [pointed, setPointed] = useState<{ query: string; id: string } | null>(null);
  const [heard, setHeard] = useState("");
  const { status, rows, retry } = useOptions(question, triggers);
  const isOpen = question !== null && status !== "none";

  // What it had, for as long as it takes to leave.
  const [last, setLast] = useState<View & { of: Question | null }>({ ...CLOSED, of: null });
  const view: View = isOpen ? { status, rows, query: question.query } : last;
  if (isOpen && (last.of !== question || last.status !== status || last.rows.length !== rows.length)) {
    setLast({ ...view, of: question });
  }

  const count = status === "failed" ? 1 : rows.length;
  const aimed = pointed && pointed.query === question?.query ? pointed.id : null;
  const found = rows.findIndex(({ option, isOffered }) => isOffered && option.id === aimed);
  const active = !isOpen ? -1 : status === "failed" ? 0 : found >= 0 ? found : rows.findIndex((row) => row.isOffered);

  const close = (): void => setQuestion(null);
  const phase = useSideList({
    isOpen,
    panel,
    field: box,
    spot: () => (question ? spotOf(question.start) : null),
    onAway: close,
  });

  const news =
    !isOpen || status === "loading"
      ? ""
      : status === "failed"
        ? `${labels.failed} ${labels.retry}`
        : count === 0
          ? labels.empty
          : labels.results(count);
  useEffect(() => {
    if (!news) return;
    const timer = setTimeout(() => setHeard(news), PAUSE);
    return () => clearTimeout(timer);
  }, [news]);

  const point = (index: number): void => {
    const row = rows.at(index);
    if (row?.isOffered && question) setPointed({ query: question.query, id: row.option.id });
  };
  const choose = (index: number): void => {
    if (!isOpen) return;
    if (status === "failed") {
      retry();
      return;
    }
    const row = rows.at(index);
    if (!row?.isOffered) return;
    const { trigger, start, query } = question;
    const { id, name } = row.option;
    setQuestion(null);
    notes.put(start, start + trigger.length + query.length, { trigger, id, name: name.replace(/\s+/g, " ") });
  };
  const ask = (note: Note, caret: number): Question | null => questionAt(note, caret, Object.keys(triggers));

  return {
    ...view,
    phase,
    isOpen,
    active,
    said: heard === news ? news : "",
    point,
    choose,
    close,
    onText: (note, caret, inputType) => {
      const next = MOVES.test(inputType ?? "") ? null : ask(note, caret);
      // Someone who's changing the letters of a name isn't asking for another.
      const isIn = ({ start, end }: Placed): boolean => start === next?.start && next.query !== "" && caret <= end;
      const broken = notes.note.names.some(isIn);
      if (broken && next) setQuiet(next.start);
      const isQuiet = broken || (quiet !== null && next?.start === quiet);
      if (!isQuiet) setQuiet(null);
      setQuestion(isQuiet ? null : next);
    },
    onSelect: ({ currentTarget: el }) => {
      if (!question) return;
      // The text changes first, and is told of by itself.
      if (el.value !== notes.note.text) return;
      const next = el.selectionStart === el.selectionEnd ? ask(notes.note, el.selectionStart) : null;
      if (next?.start !== question.start) setQuestion(null);
      else if (next.query !== question.query) setQuestion(next);
    },
    onKeyDown: (event) => {
      const { key } = event;
      if (!isOpen || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (key === "Escape") {
        close();
        setQuiet(question.start);
        event.stopPropagation(); // a dialog around it stays open
      } else if ((key === "Enter" || key === "Tab") && !event.shiftKey) {
        // With nobody to choose they do what they always do.
        if (active < 0) return;
        choose(active);
      } else {
        const offered = rows.flatMap((row, index) => (row.isOffered ? [index] : []));
        const to = event.shiftKey ? null : rowAfter(key, offered.indexOf(active), offered.length);
        if (to === null) return;
        point(offered[to]);
      }
      event.preventDefault();
    },
  };
}
