import { useRef, type KeyboardEvent, type ReactElement } from "react";
import { useClickType } from "../internal/click-type";
import { isRtl } from "./use-line";
import type { TagFieldLabels } from "./types";
import type { Tags } from "./use-tags";

interface TagProps {
  tags: Tags;
  index: number;
  labels: TagFieldLabels;
  disabled: boolean;
  readOnly: boolean;
  /** The id of the words that say what the keys do. */
  help: string;
  /** Puts the focus in the line, now: a letter goes to whatever has it once the key press has been heard. */
  onType: () => void;
}

/** One tag, and the cross that takes it out. Both are out of the Tab order: the arrows walk here from the line. */
export function Tag({ tags, index, labels, disabled, readOnly, help, onType }: TagProps): ReactElement {
  const tag = tags.tags[index];
  /** It had the focus before it was pressed. */
  const wasHere = useRef(false);
  const click = useClickType();

  const goTo = (at: number | null): void => {
    tags.goTo(at);
    onType();
  };
  const press = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const { key, currentTarget } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const isOn = (key === "ArrowRight") !== isRtl(currentTarget);
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const next = tags.wordsAt(isOn ? index + 1 : index - 1);
      if (next) next.focus();
      else goTo(isOn ? null : 0);
    } else if (key === "Home") tags.wordsAt(0)?.focus();
    else if (key === "End") goTo(null);
    else if (key === "Delete" || key === "Backspace") {
      if (!event.repeat) tags.remove(index, key === "Delete" ? "on" : "back");
    } else if (key === "F2") tags.edit(index);
    else if (key === "Escape") {
      goTo(null);
      event.stopPropagation(); // a dialog around it stays open
    } else {
      // Typing goes in after it.
      if ((key.length === 1 && key !== " ") || key === "Dead" || key === "Process" || key === "Unidentified") {
        goTo(index + 1);
      }
      return;
    }
    event.preventDefault();
  };

  return (
    <li className="anwyn-tag-item" data-anwyn-id={tags.ids[index]} style={{ order: index * 2 + 1 }}>
      <span className="anwyn-tag-bed" data-anwyn-marked={tags.marked === index ? "" : undefined}>
        <button
          type="button"
          tabIndex={-1}
          className="anwyn-tag-words"
          title={tag}
          aria-describedby={readOnly ? undefined : help}
          disabled={disabled}
          onPointerDown={(event) => {
            wasHere.current = event.currentTarget === document.activeElement;
          }}
          onKeyDown={press}
          onClick={(event) => {
            // The first press goes to it, the second changes it. A key or a screen reader changes it at once.
            if (event.detail === 0 || wasHere.current) tags.edit(index);
            else event.currentTarget.focus(); // Safari gives a button none
          }}
          onCopy={(event) => {
            event.clipboardData.setData("text/plain", tag);
            event.preventDefault();
          }}
          onCut={(event) => {
            event.clipboardData.setData("text/plain", tag);
            event.preventDefault();
            // Back, so that pasting it puts it where it was.
            tags.remove(index, "back");
          }}
          onPaste={(event) => {
            event.preventDefault();
            tags.pasteAfter(index, event.clipboardData.getData("text/plain"));
          }}
        >
          {tag}
        </button>
        {readOnly ? null : (
          <button
            type="button"
            tabIndex={-1}
            className="anwyn-tag-cross"
            aria-label={labels.remove(tag)}
            disabled={disabled}
            // The focus stays where it is, and a phone's keyboard with it.
            onMouseDown={(event) => event.preventDefault()}
            onPointerDown={click.onPointerDown}
            onClick={(event) => {
              const field = event.currentTarget.closest(".anwyn-tag-box");
              const isFinger = click.typeOf(event) === "touch";
              const isHere = field?.contains(document.activeElement) === true;
              const isInLine = isHere && document.activeElement?.tagName === "INPUT";
              if (isInLine || (isFinger && !isHere)) tags.remove(index);
              else if (isFinger) tags.remove(index, "on");
              else {
                onType();
                tags.remove(index);
              }
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m5 5 6 6m0-6-6 6" />
            </svg>
          </button>
        )}
      </span>
    </li>
  );
}
