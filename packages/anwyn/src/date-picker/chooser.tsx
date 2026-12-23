import type { KeyboardEvent, ReactElement } from "react";
import { moveCell } from "../internal/day-keys";

export interface Choice {
  id: number;
  text: string;
  chosen: boolean;
  off: boolean;
}

interface ChooserProps {
  label: string;
  choices: Choice[];
  onChoose: (id: number) => void;
  /** Asked to go past the first or last: by how much. */
  onPast: (by: number) => void;
  /** The one the Tab key reaches. */
  roving: number;
  onRove: (index: number) => void;
}

/** Twelve months, or twelve years, to jump to. */
export function Chooser({ label, choices, onChoose, onPast, roving, onRove }: ChooserProps): ReactElement {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const by = moveCell(event.key, getComputedStyle(event.currentTarget).direction === "rtl");
    if (by === null) return;
    event.preventDefault();
    const to = roving + by;
    if (to < 0 || to >= choices.length) onPast(to < 0 ? -1 : 1);
    const next = ((to % 12) + 12) % 12;
    onRove(next);
    event.currentTarget.querySelectorAll("button")[next].focus({ preventScroll: true });
  };

  return (
    <div className="anwyn-date-chooser" role="group" aria-label={label} onKeyDown={onKeyDown}>
      {choices.map((choice, i) => (
        <button
          // Keyed by place, so the focus stays put as the years change under it.
          key={i}
          type="button"
          tabIndex={i === roving ? 0 : -1}
          aria-pressed={choice.chosen}
          aria-disabled={choice.off || undefined}
          onClick={() => {
            if (!choice.off) onChoose(choice.id);
          }}
        >
          {choice.text}
        </button>
      ))}
    </div>
  );
}
