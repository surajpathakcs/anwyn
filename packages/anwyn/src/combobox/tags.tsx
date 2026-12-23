import type { KeyboardEvent, ReactElement } from "react";
import type { ComboboxOption } from "./types";

interface TagsProps {
  /** What the list of tags is called. */
  name: string;
  chosen: readonly ComboboxOption[];
  /** The one Backspace would take out next. */
  marked: string | null;
  disabled: boolean;
  remove: (label: string) => string;
  onRemove: (value: string) => void;
  /** Called to put the focus back in the input. */
  onBack: () => void;
}

export function Tags(props: TagsProps): ReactElement {
  const { name, chosen, marked, disabled, remove, onRemove, onBack } = props;

  const press = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const { key, currentTarget } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const all = [...(currentTarget.closest("ul")?.querySelectorAll("button") ?? [])];
    const forward = getComputedStyle(currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    if (key === "ArrowLeft" || key === "ArrowRight") {
      if (key !== forward) all.at(Math.max(0, index - 1))?.focus();
      else if (index + 1 < all.length) all[index + 1].focus();
      else onBack();
    } else if (key === "Delete" || key === "Backspace") {
      // The neighbour takes the focus before this one goes.
      const next = all.at(index + 1) ?? all.at(index - 1);
      if (next && next !== currentTarget) next.focus();
      else onBack();
      onRemove(chosen[index].value);
    } else if (key === "Escape") {
      onBack();
    } else {
      // A letter is typed into whatever has the focus once this is over.
      if (key.length === 1 && key !== " ") onBack();
      return;
    }
    event.preventDefault();
  };

  return (
    <ul className="anwyn-combobox-tags" role="list" aria-label={name}>
      {chosen.map((option, index) => (
        <li key={option.value}>
          <span
            className="anwyn-combobox-tag"
            data-anwyn-tag={option.value}
            data-marked={marked === option.value || undefined}
          >
            <span className="anwyn-combobox-tag-words">{option.label}</span>
            <button
              type="button"
              tabIndex={-1}
              aria-label={remove(option.label)}
              disabled={disabled}
              onClick={() => {
                onBack();
                onRemove(option.value);
              }}
              onKeyDown={(event) => press(event, index)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m5 5 6 6m0-6-6 6" />
              </svg>
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}
