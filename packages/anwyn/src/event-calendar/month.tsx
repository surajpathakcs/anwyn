import type { ReactElement } from "react";
import { monthOf, dayOfSerial } from "../internal/days";
import { Bars, type Reach } from "./bars";
import { numbers, vars, type ChipLook } from "./chip";
import type { MonthLayout } from "./layout";
import type { EventCalendarLabels } from "./types";

interface MonthProps {
  layout: MonthLayout;
  look: ChipLook;
  say: EventCalendarLabels;
  reach: Reach;
  today: number | null;
  date: number;
  /** Whether a day opens in a view of its own, and whether pressing one does anything. */
  opensDays: boolean;
  acts: boolean;
}

/** Whole weeks, with a bar for what lasts and a line for what has a time. */
export function Month({ layout, look, say, reach, today, date, opensDays, acts }: MonthProps): ReactElement {
  const { weeks } = layout;
  const { words } = look;
  const month = monthOf(dayOfSerial(date));
  const led = weeks.map((_, w) => new Set(weeks.slice(0, w).flatMap((week) => week.shown.map((bar) => bar.item.id))));

  return (
    <div className="anwyn-cal-month" style={vars(numbers({ n: weeks[0].days.length }))}>
      <div className="anwyn-cal-heads" aria-hidden="true">
        {weeks[0].days.map((day) => (
          <span key={day} className="anwyn-cal-day">
            {words.weekday(day)}
          </span>
        ))}
      </div>
      <div data-area="days">
        {weeks.map((week, w) => (
          <div key={week.days[0]} className="anwyn-cal-week" style={vars(numbers({ rows: week.rows }))}>
            {week.days.map((day) => (
              <div
                key={day}
                className="anwyn-cal-cell"
                data-cell={day}
                role={acts ? "button" : "group"}
                aria-label={words.day(day)}
                aria-current={day === today ? "date" : undefined}
                data-stop={`d:${day}`}
                data-day={day}
                data-at={0}
                data-anwyn-other={monthOf(dayOfSerial(day)) === month ? undefined : ""}
                data-anwyn-today={day === today ? "" : undefined}
                tabIndex={reach.active === `d:${day}` ? 0 : -1}
              >
                <span className="anwyn-cal-date" data-open={opensDays ? day : undefined}>
                  {words.date(day)}
                </span>
              </div>
            ))}
            <Bars week={week} look={look} say={say} reach={reach} led={led[w]} />
          </div>
        ))}
      </div>
    </div>
  );
}
