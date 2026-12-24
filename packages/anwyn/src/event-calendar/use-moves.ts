// Where events are while the app decides: times that were asked for, and what's said about them.
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLatest } from "../internal/ref";
import { itemOf, type Item } from "./items";
import { same } from "./move";
import { writeStamp, type Span } from "./stamps";
import type { TimeWords } from "./time-words";
import type { EventCalendarLabels, EventCalendarProps } from "./types";

type Told = "lifted" | "moved" | "dropped" | "returned" | "refused";
type Drafts = ReadonlyMap<string, Span>;

const isPromise = (value: unknown): value is Promise<unknown> =>
  typeof value === "object" && value !== null && "then" in value;

export function useMoves(
  { events, onMove }: Pick<EventCalendarProps, "events" | "onMove">,
  say: EventCalendarLabels,
  words: TimeWords,
) {
  const latest = useLatest({ events, onMove, say, words });
  const [drafts, setDrafts] = useState<Drafts>(() => new Map());
  const [heard, setHeard] = useState("");
  /** The last thing asked for each event: an older answer no longer counts. */
  const asks = useRef(new Map<string, object>());

  const draft = (id: string, span: Span | null): void =>
    setDrafts((now) => {
      if (span === null && !now.has(id)) return now;
      const next = new Map(now);
      if (span) next.set(id, span);
      else next.delete(id);
      return next;
    });

  const tell = (what: Told, item: Item, span: Span): void => {
    const { say: labels, words: written } = latest.current;
    setHeard(labels[what](item.event.title, written.when(span, item.allDay)));
  };

  /** Asks the app to move an event. True if it's there now, for good or until the app has answered. */
  const settle = (item: Item, to: Span): boolean => {
    const { id, event, allDay } = item;
    const ask = {};
    asks.current.set(id, ask);
    let answer: unknown;
    flushSync(() => {
      answer = latest.current.onMove?.(event, { start: writeStamp(to.start, allDay), end: writeStamp(to.end, allDay) });
      draft(id, isPromise(answer) ? to : null);
    });
    if (isPromise(answer)) {
      const done = (kept: boolean) => (): void => {
        if (asks.current.get(id) !== ask) return;
        asks.current.delete(id);
        draft(id, null);
        const home = latest.current.events.find((one) => one.id === id);
        const back = home && itemOf(home);
        if (!kept && back) tell("refused", back, back);
      };
      answer.then(done(true), done(false));
      return true;
    }
    const now = latest.current.events.find((one) => one.id === id);
    const at = now && itemOf(now);
    return at !== undefined && at !== null && same(at, to);
  };

  return { drafts, draft, settle, heard, tell, say: setHeard };
}

export type Moves = ReturnType<typeof useMoves>;
