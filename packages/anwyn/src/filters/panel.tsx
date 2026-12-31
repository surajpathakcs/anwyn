// The list that opens: what's written so far, a line to type in, and what can come next.
import { useEffect, useRef, type ReactElement, type RefObject } from "react";
import type { DayWords } from "../internal/day-context";
import { useDomId } from "../internal/dom-id";
import { useKeypad } from "../internal/keypad";
import { useLatest } from "../internal/ref";
import type { Theme } from "../internal/media";
import { List } from "./list";
import { Month } from "./month";
import { Sign } from "./sign";
import type { FiltersLabels } from "./types";
import type { Builder } from "./use-builder";
import { usePanel } from "./use-panel";
import { listOf } from "./verbs";

/** How long typing has to stop before the number of results is said (ms). */
const PAUSE = 500;

interface PanelProps {
  builder: Builder;
  labels: FiltersLabels;
  days: DayWords;
  theme: Theme;
  isSheet: boolean;
  root: RefObject<HTMLElement | null>;
  spot: () => HTMLElement | null;
  opener: () => HTMLElement | null;
  onBack: () => void;
  onSay: (text: string) => void;
}

export function Panel(props: PanelProps): ReactElement | null {
  const { builder, labels, days, theme, isSheet, root, spot, opener, onBack, onSay } = props;
  const { draft, field, isOpen, mine, soFar, rows, active, status } = builder;
  const id = useDomId("anwyn-filters");
  const shell = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { phase, onKeyDown } = usePanel({ builder, root, shell, paper, input, isSheet, spot, opener, onBack });

  const text = draft?.text ?? "";
  const kind = draft?.step === "value" ? field?.kind : undefined;
  const isTyped = kind === "text" || kind === "number";
  const results = status === "failed" ? labels.failed : rows.length > 0 ? labels.results(rows.length) : labels.empty;
  const say = useLatest(onSay);
  useEffect(() => {
    if (!isOpen || isTyped || status === "loading" || (text.trim() === "" && status !== "failed")) return;
    const timer = setTimeout(() => say.current(results), PAUSE);
    return () => clearTimeout(timer);
  }, [isOpen, isTyped, status, text, results, say]);

  const keypad = useKeypad();
  const { leave } = builder;
  const isGone = phase === "closed" && !isOpen;
  const left = useLatest(leave);
  useEffect(() => {
    if (isGone) left.current();
  }, [isGone, left]);

  if (phase === "closed" || !draft) return null;

  const isDate = kind === "date";
  const old = mine && mine.field === field?.id ? listOf(mine.value).map(String) : [];
  const name = soFar ? [soFar.field, soFar.verb, soFar.value].filter(Boolean).join(" ") : labels.add;
  const lineLabel = (): string => {
    if (draft.step === "field" && draft.isNew) return labels.find;
    if (!isTyped) return labels.findIn(field?.label ?? "");
    return kind === "number" ? labels.number : labels.words;
  };
  const placeholder = lineLabel();

  return (
    <div
      ref={shell}
      popover="manual"
      // At once: Tab on from here must pass it by.
      inert={!isOpen}
      className="anwyn-filters-shell"
      data-anwyn-theme={theme}
      data-anwyn-state={phase}
      data-anwyn-sheet={isSheet ? "" : undefined}
    >
      {isSheet ? <div className="anwyn-filters-scrim" onClick={builder.close} /> : null}
      <div
        ref={paper}
        role="dialog"
        aria-modal={isSheet || undefined}
        aria-label={name}
        tabIndex={-1}
        className="anwyn-filters-paper"
        onKeyDown={onKeyDown}
        onMouseDown={(event) => {
          // The focus stays in the line.
          if (!(event.target instanceof Element && event.target.closest("button, input"))) event.preventDefault();
        }}
      >
        {soFar || isSheet ? (
          <div className="anwyn-filters-head">
            {builder.canGoBack ? (
              <button type="button" className="anwyn-filters-back" aria-label={labels.back} onClick={builder.back}>
                <Sign is="back" />
              </button>
            ) : null}
            <p>
              {soFar ? (
                <>
                  <b>{soFar.field}</b> {soFar.verb} {soFar.value === "" ? null : <b>{soFar.value}</b>}
                </>
              ) : (
                labels.add
              )}
            </p>
            {isSheet ? (
              <button type="button" className="anwyn-filters-done" onClick={builder.close}>
                {labels.done}
              </button>
            ) : null}
          </div>
        ) : null}
        {isDate ? (
          <Month
            days={days}
            chosen={draft.low === null ? old : [String(draft.low)]}
            previous={labels.previous}
            next={labels.next}
            onChoose={builder.give}
          />
        ) : (
          <>
            <div className="anwyn-filters-line">
              {isTyped ? null : <Sign is="look" />}
              <input
                ref={input}
                type="text"
                role="combobox"
                aria-label={placeholder}
                aria-autocomplete="list"
                aria-expanded={rows.length > 0}
                aria-controls={`${id}-list`}
                aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint={isTyped ? "done" : "go"}
                inputMode={kind === "number" ? keypad : undefined}
                placeholder={placeholder}
                value={text}
                onChange={(event) => builder.type(event.currentTarget.value)}
              />
            </div>
            <List
              id={id}
              label={name}
              rows={rows}
              active={active}
              text={isTyped ? "" : text}
              isBusy={status === "loading"}
              isMultiple={kind === "choice"}
              onPoint={builder.point}
            />
            {rows.length > 0 || (isTyped && text.trim() === "") ? null : (
              <p className="anwyn-filters-note">
                {status === "loading" ? labels.loading : status === "failed" ? labels.failed : labels.empty}
                {status === "failed" ? (
                  <button
                    type="button"
                    onClick={() => {
                      (input.current ?? paper.current)?.focus({ preventScroll: true });
                      builder.retry();
                    }}
                  >
                    {labels.retry}
                  </button>
                ) : null}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
