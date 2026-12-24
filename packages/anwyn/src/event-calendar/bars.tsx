// The bars and lines over a row of days: the all-day strip, or one week of a month.
import type { ReactElement } from "react";
import { Chip, numbers, vars, type ChipLook } from "./chip";
import type { WeekLayout } from "./layout";
import type { EventCalendarLabels } from "./types";

export interface Reach {
  /** The key of the stop Tab reaches. */
  active: string | undefined;
  lifted: string | null;
}

interface BarsProps {
  week: WeekLayout;
  look: ChipLook;
  say: EventCalendarLabels;
  reach: Reach;
  /** The events that began in a row above, so this isn't the part that's focused. */
  led?: ReadonlySet<string>;
}

export function Bars({ week, look, say, reach, led }: BarsProps): ReactElement {
  return (
    <>
      {week.shown.map(({ item, from, to, row, opens, closes }) => (
        <Chip
          key={item.id}
          item={item}
          look={look}
          shape={item.bar ? "bar" : "line"}
          part={String(week.days[0])}
          leads={!led?.has(item.id)}
          day={week.days[from]}
          at={-1}
          tabs={reach.active === `e:${item.id}`}
          lifted={reach.lifted === item.id}
          opensHere={opens}
          closesHere={closes}
          style={numbers({ c: from, span: to - from + 1, place: row })}
        />
      ))}
      {week.hidden.map((count, c) => {
        const day = week.days[c];
        return count > 0 ? (
          <button
            key={`more-${day}`}
            type="button"
            className="anwyn-cal-more"
            style={vars(numbers({ c, place: week.rows - 1 }))}
            aria-label={say.moreOn(count, look.words.day(day))}
            data-open={day}
            data-stop={`m:${day}`}
            data-day={day}
            data-at={-1}
            tabIndex={reach.active === `m:${day}` ? 0 : -1}
          >
            <span>{say.more(count)}</span>
          </button>
        ) : null;
      })}
    </>
  );
}
