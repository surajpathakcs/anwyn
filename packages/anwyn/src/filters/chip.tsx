// One filter in the row: a sentence of small buttons, and a cross.
import type { MouseEvent, ReactElement, ReactNode } from "react";
import type { Part } from "./draft";
import { Sign } from "./sign";
import type { Sentence } from "./sentence";

export type Word = Part | "remove";

interface ChipProps {
  id: string;
  sentence: Sentence;
  icon: ReactNode;
  /** The words that can be pressed. The others are only words. */
  words: readonly Word[];
  /** The word the Tab key reaches, if it's in this one. */
  stop: Word | null;
  /** The word whose list is open. */
  open: Part | null;
  /** It's still being written, and there's no such filter yet. */
  isDraft: boolean;
  isMarked: boolean;
  removeLabel: string;
  onOpen: (part: Part) => void;
  onRemove: (event: MouseEvent) => void;
}

const PARTS: readonly Part[] = ["field", "verb", "value"];

export function Chip(props: ChipProps): ReactElement {
  const { id, sentence, icon, words, stop, open, isDraft, isMarked, removeLabel, onOpen, onRemove } = props;
  return (
    <div
      role="group"
      aria-label={sentence.whole}
      className="anwyn-filters-chip"
      data-anwyn-id={id}
      data-anwyn-draft={isDraft ? "" : undefined}
      data-anwyn-marked={isMarked ? "" : undefined}
      inert={isDraft}
    >
      {PARTS.filter((part) => sentence[part] !== "").map((part) => {
        const inside = (
          <>
            {part === "field" && icon !== undefined && icon !== null ? (
              <span className="anwyn-filters-icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            <span className="anwyn-filters-text">{sentence[part]}</span>
          </>
        );
        if (!words.includes(part))
          return (
            <span key={part} className="anwyn-filters-word" data-anwyn-part={part}>
              {inside}
            </span>
          );
        return (
          <button
            key={part}
            type="button"
            className="anwyn-filters-word"
            data-anwyn-part={part}
            tabIndex={stop === part ? 0 : -1}
            aria-haspopup="dialog"
            aria-expanded={open === part}
            onClick={() => onOpen(part)}
          >
            {inside}
          </button>
        );
      })}
      <button
        type="button"
        className="anwyn-filters-remove"
        data-anwyn-part="remove"
        tabIndex={stop === "remove" ? 0 : -1}
        aria-label={removeLabel}
        onClick={onRemove}
      >
        <Sign is="cross" />
      </button>
    </div>
  );
}
