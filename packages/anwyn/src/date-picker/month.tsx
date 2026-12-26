import type { CSSProperties, ReactElement, ReactNode } from "react";
import { srOnly } from "../internal/sr-only";
import { monthGrid, partsOf, type Day, type Month } from "../internal/days";
import { bandOf, canPress, inBounds, isTaken, stretchOf, type DateRange, type End, type Rules } from "./range";
import type { Tongue } from "./use-context";

interface MonthProps {
  id: string;
  month: Month;
  /** -1 waits before the shown month, 1 after it. */
  side: -1 | 0 | 1;
  tongue: Tongue;
  rules: Rules;
  chosen: DateRange;
  isRange: boolean;
  /** Which day of a range is asked for. */
  asked: End;
  pointed: Day;
  today: Day;
  /** The one day the Tab key reaches. */
  roving: Day;
  noteOf: ((day: Day) => ReactNode) | undefined;
  onPress: (day: Day) => void;
  onPoint: (day: Day) => void;
}

const vars = (values: Record<string, number>): CSSProperties =>
  Object.fromEntries(Object.entries(values).map(([name, n]) => [`--anwyn-date-${name}`, n]));

/** One month. Its neighbours wait at either side, out of reach, until it's their turn. */
export function MonthPane(props: MonthProps): ReactElement {
  const { id, month, side, tongue, rules, chosen, isRange, asked, pointed, today, roving, noteOf } = props;
  const { onPress, onPoint } = props;
  const { words, weekStart, labels } = tongue;
  const weeks = monthGrid(month, weekStart);
  const band = isRange ? bandOf(chosen, pointed, rules) : null;

  const markAt = (day: Day): ReactElement | null => {
    const week = weeks.findIndex((days) => days.includes(day));
    if (!day || week < 0) return null;
    return (
      <div className="anwyn-date-mark" aria-hidden="true" style={vars({ row: week, col: weeks[week].indexOf(day) })} />
    );
  };

  return (
    <div
      className="anwyn-date-month"
      role="grid"
      aria-label={words.title(month)}
      aria-multiselectable={isRange || undefined}
      aria-hidden={side === 0 ? undefined : true}
      inert={side !== 0}
      data-anwyn-side={side}
    >
      <div role="row" style={srOnly}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} role="columnheader">
            {words.weekdays[(weekStart + i) % 7].long}
          </span>
        ))}
      </div>
      {/* Keyed by place, so a mark that moves within the month glides there. */}
      {markAt(chosen.from)}
      {isRange && chosen.to !== chosen.from ? markAt(chosen.to) : null}
      {weeks.map((week, w) => {
        const stretch = stretchOf(week, band);
        return (
          <div key={w} role="row" className="anwyn-date-week">
            {isRange ? (
              <div
                className="anwyn-date-band"
                aria-hidden="true"
                data-anwyn-opens={stretch.opens ? "" : undefined}
                data-anwyn-closes={stretch.closes ? "" : undefined}
                data-anwyn-none={stretch.end < stretch.start ? "" : undefined}
                style={vars({ start: stretch.start, end: stretch.end })}
              />
            ) : null}
            {week.map((day, i) => {
              if (!day) return <div key={i} role="gridcell" />;
              const note = noteOf?.(day);
              const noteId = note === null || note === undefined ? undefined : `${id}-${day}`;
              const end = day === chosen.from || day === chosen.to;
              const within = band !== null && day >= band.from && day <= band.to;
              const off = !canPress(isRange ? chosen : null, day, rules, asked);
              // The day somebody else arrives can still be the one you leave on.
              const taken = off && isTaken(day, rules);
              return (
                <div key={day} role="gridcell" aria-selected={end || (isRange && chosen.to !== "" && within)}>
                  <button
                    type="button"
                    className="anwyn-date-day"
                    tabIndex={side === 0 && day === roving ? 0 : -1}
                    data-anwyn-day={day}
                    data-anwyn-roving={side === 0 && day === roving ? "" : undefined}
                    data-anwyn-end={end ? "" : undefined}
                    data-anwyn-taken={taken ? "" : undefined}
                    data-anwyn-outside={inBounds(day, rules) ? undefined : ""}
                    aria-label={taken ? `${words.full(day)}, ${labels.unavailable}` : words.full(day)}
                    aria-describedby={noteId}
                    aria-disabled={off || undefined}
                    aria-current={day === today ? "date" : undefined}
                    onClick={() => onPress(day)}
                    onPointerEnter={() => onPoint(day)}
                    onFocus={() => onPoint(day)}
                  >
                    <span className="anwyn-date-number">{partsOf(day).date}</span>
                    {noteId === undefined ? null : (
                      <span className="anwyn-date-note" id={noteId}>
                        {note}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
