import type { ReactElement } from "react";
import { numbers, vars } from "./chip";
import { weekdayNames } from "./time-words";
import type { Page } from "./use-page";

/** The page a server draws when nobody told it the date: the same size and lines, without any days. */
export function Waiting({ page, hours }: { page: Page; hours: readonly [number, number] }): ReactElement {
  const { words, week, view } = page;
  const names = view === "day" ? [""] : weekdayNames(words, week.weekdays, week.weekStart);
  if (view === "list") return <div className="anwyn-cal-none" />;
  return (
    <div className="anwyn-cal-scroll" style={vars(numbers({ n: names.length }))}>
      <div className="anwyn-cal-head">
        <div className="anwyn-cal-heads" aria-hidden="true">
          {names.map((name) => (
            <span key={name} className="anwyn-cal-day">
              {name} <b>&nbsp;</b>
            </span>
          ))}
        </div>
        <span className="anwyn-cal-side" />
        <div className="anwyn-cal-strip" style={vars(numbers({ rows: 1 }))} />
      </div>
      <div className="anwyn-cal-clock" />
      <div className="anwyn-cal-canvas" style={vars(numbers({ hours: hours[1] - hours[0] }))} />
    </div>
  );
}
