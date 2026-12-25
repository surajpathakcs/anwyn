import { useRef, type KeyboardEvent, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { useNudge } from "../internal/use-nudge";
import { answerOf, givenOf } from "./answers";
import { Ask } from "./ask";
import { Summary } from "./summary";
import type { QuestionsLabels, QuestionsProps } from "./types";
import { useGlide } from "./use-glide";
import { useQuestions } from "./use-questions";

const words: Required<QuestionsLabels> = {
  place: (at, count) => `${at} of ${count}`,
  back: "Back",
  next: "Next",
  pass: "Leave it",
  skip: "Skip all",
  other: "In your own words",
  choose: "Choose an answer first.",
  write: "Write your answer first.",
  summary: "Your answers",
  change: "Change",
  none: "No answer",
  send: "Send",
  sending: "Sending",
  sent: "Sent",
  lost: "They didn’t get through. Try again.",
};

/** Questions one at a time, answered by a press or a number key. */
export function Questions({
  items,
  onDone,
  onSkip,
  labels: theirs,
  theme = "auto",
  className,
  ref,
  onKeyDown,
  ...rest
}: QuestionsProps): ReactElement {
  const labels = { ...words, ...theirs };
  const id = useDomId("anwyn-questions");
  const root = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(ref, root);
  const card = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLFieldSetElement>(null);
  const heading = useRef<HTMLParagraphElement>(null);
  /** Whether the focus comes along to the next view. */
  const follows = useRef(false);

  const glide = useGlide(card);
  const state = useQuestions(items, onDone, () => {
    follows.current = root.current?.contains(document.activeElement) ?? false;
    glide.note();
  });
  const { item, index, view, book, stage, isStuck } = state;

  useIsoLayoutEffect(() => {
    glide.play();
    if (!follows.current) return;
    follows.current = false;
    const inputs = [...(field.current?.querySelectorAll<HTMLInputElement>("input:not([data-anwyn-words])") ?? [])];
    const to = inputs.find((input) => input.checked) ?? inputs.at(0) ?? field.current ?? heading.current;
    to?.focus({ preventScroll: true });
  }, [view, stage, glide]);

  const isBusy = stage === "sending" || stage === "sent";
  const isEnd = item === undefined;
  const isEmpty = item !== undefined && answerOf(book, item).length === 0;
  const place = isEnd ? "" : labels.place(index + 1, items.length);

  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    const { key, target, nativeEvent } = event;
    if (event.altKey || event.ctrlKey || event.metaKey || nativeEvent.isComposing || !(target instanceof HTMLElement))
      return;
    const isButton = target.closest("button, a") !== null;
    const isWords = target instanceof HTMLInputElement && target.type === "text";
    if (key === "Enter" && !event.shiftKey && !isButton) {
      event.preventDefault();
      // Held down, it would run through everything.
      if (!event.repeat) state.next();
    } else if (key === "Backspace" && !(isWords && target.value !== "") && !event.repeat && state.canGoBack) {
      event.preventDefault();
      state.back();
    } else if (/^[1-9]$/.test(key) && !isWords && item) {
      const n = Number(key) - 1;
      const inputs = field.current?.querySelectorAll<HTMLInputElement>("input:not([data-anwyn-words])") ?? [];
      if (n >= inputs.length || isBusy) return;
      event.preventDefault();
      const input = inputs[n];
      input.focus();
      const own = "anwynOwn" in input.dataset;
      if (own) field.current?.querySelector<HTMLInputElement>("[data-anwyn-words]")?.focus();
      if (item.many ? !own || !input.checked : !input.checked) input.click();
    }
  };

  const isWriting = item !== undefined && (item.options.length === 0 || givenOf(book, item.id).own);
  const why = isStuck ? (isWriting ? labels.write : labels.choose) : null;
  const note = stage === "lost" ? labels.lost : why;
  useNudge(field, why);
  const isLast = isEnd || state.isOnly;
  const go =
    stage === "sending" ? labels.sending : isLast ? labels.send : isEmpty && item.optional ? labels.pass : labels.next;

  return (
    <div
      role="group"
      {...rest}
      ref={setRoot}
      className={cx("anwyn-questions", className)}
      data-anwyn-theme={theme}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) onKey(event);
      }}
    >
      {items.length > 0 && (
        <div ref={card} className="anwyn-questions-card">
          <div className="anwyn-questions-top">
            <button
              type="button"
              aria-label={labels.back}
              aria-disabled={!state.canGoBack}
              onClick={state.back}
              hidden={!state.canGoBack && !isBusy}
            >
              <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
                <path d="M9.75 4 5.75 8l4 4" />
              </svg>
            </button>
            {!state.isOnly && <span aria-hidden="true">{place}</span>}
            {onSkip && stage !== "sent" && (
              <button
                type="button"
                className="anwyn-questions-skip"
                aria-disabled={isBusy}
                onClick={() => !isBusy && onSkip()}
              >
                {labels.skip}
              </button>
            )}
          </div>
          <div key={view} className="anwyn-questions-view" data-anwyn-way={state.way}>
            {item ? (
              <Ask {...{ item, book, place, id, field, labels, isStuck, isBusy }} change={state.change} />
            ) : (
              <Summary {...{ items, book, labels, heading, isBusy }} isSent={stage === "sent"} onVisit={state.visit} />
            )}
          </div>
          {stage !== "sent" && (
            <div className="anwyn-questions-bottom">
              <span id={`${id}-note`} role="alert" data-anwyn-lost={stage === "lost" ? "" : undefined}>
                {note}
              </span>
              <button
                type="button"
                className="anwyn-questions-go"
                aria-disabled={isBusy || undefined}
                onClick={state.next}
              >
                {go}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
