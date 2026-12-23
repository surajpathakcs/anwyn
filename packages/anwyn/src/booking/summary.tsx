// The last step: the card, your own fields and the button, then the tick.
import { useRef, type ReactElement, type ReactNode } from "react";
import type { DayWords } from "../internal/day-context";
import { useIsoLayoutEffect } from "../internal/ref";
import { growCard } from "./grow-card";
import { timesOf, zoneName } from "./slots";
import type { BookingLabels } from "./types";
import type { BookingState } from "./use-booking";

interface SummaryProps {
  state: BookingState;
  /** The pressed instant. */
  at: number;
  title: string;
  tongue: DayWords;
  labels: BookingLabels;
  children: ReactNode;
}

export function Summary({ state, at, title, tongue, labels, children }: SummaryProps): ReactElement {
  const { view, zone, minutes, atDay, busy } = state;
  const { words } = tongue;
  const span = timesOf([at, at + minutes * 60_000], tongue.locale, zone);
  const card = useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    const start = state.takeStart();
    if (view === "summary" && start && card.current) growCard(card.current, start);
    // Only a change of step moves the card.
  }, [view]);

  return (
    <form
      hidden={view === "month" || view === "times"}
      onSubmit={(event) => {
        event.preventDefault();
        state.submit(new FormData(event.currentTarget));
      }}
    >
      <div ref={card} className="anwyn-book-card">
        {view === "done" ? (
          <svg className="anwyn-book-tick" viewBox="0 0 24 24" aria-hidden="true">
            <path pathLength="1" d="M5 12.5 10 17.5 19 7" />
          </svg>
        ) : null}
        <h3 className="anwyn-book-what" tabIndex={-1}>
          {view === "done" ? <span className="anwyn-book-booked">{labels.booked}</span> : null}
          {title}
        </h3>
        <p>{words.full(atDay)}</p>
        <p>
          {span[0]} {labels.to} {span[1]}
        </p>
        <p className="anwyn-book-where">{zoneName(zone, at)}</p>
        {view === "done" ? null : (
          <button
            type="button"
            className="anwyn-book-soft anwyn-book-change"
            aria-disabled={busy || undefined}
            onClick={state.change}
          >
            {labels.change}
          </button>
        )}
      </div>
      <div className="anwyn-book-fields" hidden={view === "done"}>
        {children}
        <button type="submit" className="anwyn-book-confirm" aria-disabled={busy || undefined}>
          {busy ? labels.booking : labels.confirm}
        </button>
      </div>
    </form>
  );
}
