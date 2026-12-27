import { useRef, type FocusEvent, type KeyboardEvent, type ReactElement } from "react";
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
  slow: "Still sending. You can wait, try again or go back.",
  again: "Try again",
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
  onFocus,
  onBlur,
  tabIndex,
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
  /** The root, while the focus is inside. React doesn't hear the blur of what it takes out itself. */
  const inside = useRef<HTMLElement | null>(null);

  const glide = useGlide(card);
  const state = useQuestions(items, onDone, () => {
    follows.current = root.current?.contains(document.activeElement) ?? false;
    glide.note();
  });
  const { item, index, view, book, stage, isStuck } = state;

  const here = (): HTMLElement | null => {
    const inputs = [...(field.current?.querySelectorAll<HTMLInputElement>("input:not([data-anwyn-words])") ?? [])];
    return inputs.find((input) => input.checked) ?? inputs.at(0) ?? field.current ?? heading.current;
  };

  useIsoLayoutEffect(() => {
    glide.play();
    if (!follows.current) return;
    follows.current = false;
    here()?.focus({ preventScroll: true });
  }, [view, stage, glide]);

  // The app took away what had the focus: it goes to what's shown now, not to the page.
  useIsoLayoutEffect(() => {
    const box = inside.current;
    const at = document.activeElement;
    // The root holds it only while there's nothing in it.
    const isParked = at === box && items.length > 0 && tabIndex === undefined;
    if (box && (at === document.body || isParked)) (here() ?? box).focus({ preventScroll: true });
  });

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
      if (item.multiple ? !own || !input.checked : !input.checked) input.click();
    }
  };

  const isWriting = item !== undefined && (item.options.length === 0 || givenOf(book, item.id).own);
  const why = isStuck ? (isWriting ? labels.write : labels.choose) : null;
  const note = stage === "lost" ? labels.lost : stage === "slow" ? labels.slow : why;
  useNudge(field, why);
  const isLast = isEnd || state.isOnly;
  const onward = isLast ? labels.send : isEmpty && item.optional ? labels.pass : labels.next;
  const go = stage === "sending" ? labels.sending : stage === "slow" ? labels.again : onward;

  return (
    <div
      role="group"
      {...rest}
      ref={setRoot}
      className={cx("anwyn-questions", className)}
      data-anwyn-theme={theme}
      tabIndex={tabIndex ?? (items.length === 0 ? -1 : undefined)}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        inside.current = event.currentTarget;
        onFocus?.(event);
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        // Still the active one when it's only the window that lost the focus.
        if (document.activeElement !== event.target) inside.current = null;
        onBlur?.(event);
      }}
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
                onClick={() => !isBusy && !state.isNew() && onSkip()}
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
