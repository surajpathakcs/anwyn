import type { KeyboardEvent, ReactElement } from "react";
import type { DayWords } from "../internal/day-context";
import { monthGrid, partsOf, type Day, type Month } from "../internal/days";
import { srOnly } from "../internal/sr-only";
import type { Slot } from "./slots";
import type { BookingLabels } from "./types";

interface MonthProps {
  month: Month;
  tongue: DayWords;
  labels: BookingLabels;
  free: ReadonlyMap<Day, readonly Slot[]>;
  today: Day;
  chosen: Day;
  /** The week that stays while the others are folded away, or -1. */
  kept: number;
  /** The one day the Tab key reaches. */
  roving: Day;
  onPress: (day: Day) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}

export function MonthGrid(props: MonthProps): ReactElement {
  const { month, tongue, labels, free, today, chosen, kept, roving, onPress, onKeyDown } = props;
  const { words, weekStart } = tongue;
  const weekdays = Array.from({ length: 7 }, (_, i) => words.weekdays[(weekStart + i) % 7]);
  const weeks = month ? monthGrid(month, weekStart) : [];

  return (
    <>
      <div className="anwyn-book-weekdays" aria-hidden="true">
        {weekdays.map((day) => (
          <span key={day.long}>{day.short.replace(".", "").slice(0, 3)}</span>
        ))}
      </div>
      <div role="grid" aria-label={month ? words.title(month) : undefined} onKeyDown={onKeyDown}>
        <div role="row" style={srOnly}>
          {weekdays.map((day) => (
            <span key={day.long} role="columnheader">
              {day.long}
            </span>
          ))}
        </div>
        {weeks.map((week, w) => {
          const folded = kept >= 0 && w !== kept;
          return (
            <div key={`${month}-${w}`} className="anwyn-book-fold" data-anwyn-folded={folded ? "" : undefined}>
              <div role="row" className="anwyn-book-week" inert={folded}>
                {week.map((day, i) => {
                  if (!day) return <div key={i} role="gridcell" />;
                  const count = free.get(day)?.length ?? 0;
                  return (
                    <div key={day} role="gridcell" aria-selected={day === chosen}>
                      <button
                        type="button"
                        className="anwyn-book-day"
                        tabIndex={day === roving ? 0 : -1}
                        data-anwyn-day={day}
                        data-anwyn-free={count ? "" : undefined}
                        data-anwyn-chosen={day === chosen ? "" : undefined}
                        aria-label={count ? `${words.full(day)}, ${labels.free(count)}` : words.full(day)}
                        aria-disabled={count ? undefined : true}
                        aria-current={day === today ? "date" : undefined}
                        onClick={count ? () => onPress(day) : undefined}
                      >
                        {partsOf(day).date}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

interface NothingProps {
  labels: BookingLabels;
  /** The first free day after the shown month, if there is one. */
  later: Day | undefined;
  onJump: (day: Day) => void;
}

export function NothingFree({ labels, later, onJump }: NothingProps): ReactElement {
  return (
    <div className="anwyn-book-note">
      <p>{labels.nothing}</p>
      {later ? (
        <button type="button" className="anwyn-book-soft" onClick={() => onJump(later)}>
          {labels.nextFree}
        </button>
      ) : null}
    </div>
  );
}
