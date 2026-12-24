// What's in the list for the question being asked, when the answer may be slow, late or never come.
import { useEffect, useState } from "react";
import { find } from "../internal/find";
import { useLatest } from "../internal/ref";
import type { Question } from "./question";
import type { MentionFieldProps, MentionOption } from "./types";

export interface Row {
  option: MentionOption;
  /** False while the list is an old one and this isn't what's being asked for now. */
  isOffered: boolean;
}

export interface Answer {
  /** "none": there's nothing to show, and no use in saying so. */
  status: "none" | "loading" | "ready" | "failed";
  rows: readonly Row[];
}

interface Reply {
  key: string;
  options: readonly MentionOption[];
  isFailed: boolean;
}

const nameOf = (option: MentionOption): string => option.name;
const NOTHING: Answer = { status: "none", rows: [] };

export function useOptions(
  question: Question | null,
  triggers: MentionFieldProps["triggers"],
): Answer & { retry: () => void } {
  const source = question ? triggers[question.trigger] : undefined;
  const [reply, setReply] = useState<Reply | null>(null);
  const [tries, setTries] = useState(0);
  const now = useLatest({ question, triggers });

  // Only these: an app may well write its triggers anew each time it renders.
  const key = question && typeof source === "function" ? JSON.stringify([question.trigger, question.query]) : null;
  if (key === null && reply) setReply(null);
  useEffect(() => {
    const { question, triggers } = now.current;
    const search = question ? triggers[question.trigger] : undefined;
    if (key === null || !question || typeof search !== "function") return;
    const stop = new AbortController();
    const answer = (options: readonly MentionOption[] | null): void => {
      // The answer to an old question, or to nobody.
      if (stop.signal.aborted) return;
      setReply((was) => ({ key, options: options ?? was?.options ?? [], isFailed: options === null }));
    };
    new Promise<readonly MentionOption[]>((resolve) => resolve(search(question.query, stop.signal))).then(answer, () =>
      answer(null),
    );
    return () => stop.abort();
  }, [key, tries, now]);

  const retry = (): void => {
    setReply((was) => was && { ...was, key: "", isFailed: false });
    setTries((count) => count + 1);
  };
  const answerNow = (): Answer => {
    if (!question || !source) return NOTHING;
    const { query } = question;
    // Past a space it may as well be the rest of the sentence.
    const isPast = /\s/.test(query);
    if (typeof source !== "function") {
      const rows = find(source, query, nameOf).map((option) => ({ option, isOffered: true }));
      return rows.length === 0 && isPast ? NOTHING : { status: "ready", rows };
    }
    const isNow = reply?.key === key;
    if (isNow && reply.isFailed) return isPast ? NOTHING : { status: "failed", rows: [] };
    const options = reply?.options ?? [];
    const still = isNow ? null : new Set(find(options, query, nameOf));
    if (isPast && (still ? still.size : options.length) === 0) return NOTHING;
    return {
      status: isNow ? "ready" : "loading",
      rows: options.map((option) => ({ option, isOffered: still === null || still.has(option) })),
    };
  };
  return { ...answerNow(), retry };
}
