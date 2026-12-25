// Where the reader is, what they've answered, and sending it.
import { useRef, useState } from "react";
import { allAnswers, isMissing, type Book } from "./answers";
import type { Question, QuestionsProps } from "./types";

/** After the last question. */
const END = -1;
export type Stage = "open" | "sending" | "sent" | "lost";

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

  const go = (to: number, on: boolean): void => {
    before();
    setStuck(false);
    if (stage === "lost") setStage("open");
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
    setStage("sending");
    try {
      await onDone(allAnswers(book, items));
    } catch {
      setStage("lost");
      return;
    }
    before();
    setAt({ index: END });
    setStage("sent");
  };

  return {
    item,
    index,
    view: item ? `question ${item.id}` : "end",
    way,
    book,
    stage,
    isStuck,
    isOnly,
    canGoBack: !isBusy && (item === undefined || index > 0),
    change(next) {
      if (isBusy) return;
      setStuck(false);
      setBook(next);
    },
    next() {
      if (isBusy) return;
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
