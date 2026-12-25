// Where the reader is, what they've answered, and sending it.
import { useEffect, useRef, useState } from "react";
import { useIsoLayoutEffect } from "../internal/ref";
import { allAnswers, isMissing, type Book } from "./answers";
import type { Question, QuestionsProps } from "./types";

/** After the last question. */
const END = -1;
/** A new view takes no press on the way on for this long: it may be the second of two (ms). */
const HOLD = 400;
/** After this long without an answer, they may try again or go back (ms). */
const SLOW = 8000;
export type Stage = "open" | "sending" | "slow" | "sent" | "lost";

export interface QuestionsState {
  /** The question shown, or undefined at the end. */
  item: Question | undefined;
  index: number;
  /** Changes with every view. */
  view: string;
  /** Which way they went to get here. The first view hasn't come from anywhere. */
  way: "on" | "back" | undefined;
  book: Book;
  stage: Stage;
  /** Nothing to go on with yet: they tried. */
  isStuck: boolean;
  /** Only one question, so there's nothing to sum up. */
  isOnly: boolean;
  canGoBack: boolean;
  /** Just appeared, so a press now was meant for what stood there before. */
  isNew: () => boolean;
  change: (next: (book: Book) => Book) => void;
  next: () => void;
  back: () => void;
  /** From the summary, to change one answer and come back. */
  visit: (index: number) => void;
}

export function useQuestions(
  items: readonly Question[],
  onDone: QuestionsProps["onDone"],
  before: () => void,
): QuestionsState {
  const [book, setBook] = useState<Book>({});
  // The id as well: questions may come and go around the one that's shown.
  const [at, setAt] = useState<{ index: number; id?: string }>({ index: 0, id: items.at(0)?.id });
  const [way, setWay] = useState<QuestionsState["way"]>();
  const [stage, setStage] = useState<Stage>("open");
  const [isStuck, setStuck] = useState(false);
  /** Came from the summary, so the way on is back to it. */
  const visiting = useRef(false);

  const same = items.findIndex(({ id }) => id === at.id);
  const index = at.index === END ? END : same >= 0 ? same : Math.min(at.index, items.length - 1);
  const item = index === END ? undefined : items.at(index);
  const isOnly = items.length === 1;
  const isBusy = stage === "sending" || stage === "sent";

  const view = item ? `question ${item.id}` : "end";

  const seen = useRef(view);
  const since = useRef(-Infinity);
  useIsoLayoutEffect(() => {
    if (seen.current === view) return;
    seen.current = view;
    since.current = performance.now();
  }, [view]);
  const isNew = (): boolean => performance.now() - since.current < HOLD;

  /** Goes up when what's on its way is given up, or has arrived. */
  const batch = useRef(0);
  const tries = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** They went on to something else, so a late answer is about what they've left. */
  const giveUp = (): void => {
    batch.current += 1;
    clearTimeout(timer.current);
    if (stage === "lost" || stage === "slow") setStage("open");
  };

  const go = (to: number, on: boolean): void => {
    before();
    setStuck(false);
    giveUp();
    setWay(on ? "on" : "back");
    setAt(to === END ? { index: END } : { index: to, id: items[to].id });
  };

  const send = async (): Promise<void> => {
    const missing = items.findIndex((one) => isMissing(book, one));
    if (missing >= 0) {
      visiting.current = true;
      if (missing !== index) go(missing, false);
      setStuck(true);
      return;
    }
    const mine = batch.current;
    const nth = ++tries.current;
    setStage("sending");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStage("slow"), SLOW);
    try {
      await onDone(allAnswers(book, items));
    } catch {
      // Only the latest try can say it was lost.
      if (mine !== batch.current || nth !== tries.current) return;
      clearTimeout(timer.current);
      setStage("lost");
      return;
    }
    // Any try of the same answers may say they arrived, once.
    if (mine !== batch.current) return;
    batch.current += 1;
    clearTimeout(timer.current);
    before();
    setAt({ index: END });
    setStage("sent");
  };

  return {
    item,
    index,
    view,
    way,
    book,
    stage,
    isStuck,
    isOnly,
    canGoBack: !isBusy && (item === undefined || index > 0),
    isNew,
    change(next) {
      if (isBusy) return;
      setStuck(false);
      giveUp();
      setBook(next);
    },
    next() {
      if (isBusy || isNew()) return;
      if (item && isMissing(book, item)) setStuck(true);
      else if (item === undefined || isOnly) void send();
      else if (visiting.current || index === items.length - 1) {
        visiting.current = false;
        go(END, true);
      } else go(index + 1, true);
    },
    back() {
      if (isBusy) return;
      visiting.current = false;
      if (item === undefined) go(items.length - 1, false);
      else if (index > 0) go(index - 1, false);
    },
    visit(to) {
      if (isBusy) return;
      visiting.current = true;
      go(to, false);
    },
  };
}
