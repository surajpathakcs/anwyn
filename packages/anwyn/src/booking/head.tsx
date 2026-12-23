// The month's name, and the buttons either side of it or the way back to it.
import type { ReactElement } from "react";
import type { Words } from "../internal/day-words";
import { addToMonth } from "../internal/days";
import { useDomId } from "../internal/dom-id";
import { Icon } from "./icon";
import type { BookingLabels } from "./types";
import type { BookingState } from "./use-booking";

export function Head({
  state,
  words,
  labels,
}: {
  state: BookingState;
  words: Words;
  labels: BookingLabels;
}): ReactElement {
  const { view, shown, floor } = state;
  const id = useDomId("anwyn-book");
  const offBack = !shown || Boolean(floor && shown <= floor);
  return (
    <div className="anwyn-book-head">
      <h3 id={`${id}-month`} className="anwyn-book-title">
        {view === "times" ? (
          <button
            type="button"
            className="anwyn-book-back"
            aria-label={`${words.title(shown)}, ${labels.back}`}
            onClick={state.toMonth}
          >
            <Icon className="anwyn-book-arrow" d="M13 8H3.5M7.5 4l-4 4 4 4" />
            {words.title(shown)}
          </button>
        ) : shown ? (
          words.title(shown)
        ) : null}
      </h3>
      {view === "month" ? (
        <>
          <button
            type="button"
            className="anwyn-book-step"
            aria-label={labels.previous}
            aria-disabled={offBack || undefined}
            onClick={offBack ? undefined : () => state.show(addToMonth(shown, -1))}
          >
            <Icon className="anwyn-book-arrow" d="M10 3.5 5.5 8l4.5 4.5" />
          </button>
          <button
            type="button"
            className="anwyn-book-step"
            aria-label={labels.next}
            onClick={shown ? () => state.show(addToMonth(shown, 1)) : undefined}
          >
            <Icon className="anwyn-book-arrow" d="M6 3.5 10.5 8 6 12.5" />
          </button>
        </>
      ) : null}
    </div>
  );
}
