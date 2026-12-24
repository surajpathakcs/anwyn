// The table of days: a column for each week, a row for each weekday.
import type { CSSProperties, ReactElement } from "react";
import { srOnly } from "../internal/sr-only";
import type { ActivityProps } from "./types";
import type { Cell, useActivity } from "./use-activity";

interface GridProps {
  label: string;
  state: ReturnType<typeof useActivity>;
  href: ActivityProps["href"];
  pressable: boolean;
}

export function Grid({ label, state, href, pressable }: GridProps): ReactElement {
  const { weeks, cells, starts, named, tongue, roving } = state;
  const { words, weekStart } = tongue;

  const day = (cell: Cell, week: number): ReactElement => {
    const shared = {
      className: "anwyn-activity-day",
      tabIndex: cell.date === roving ? 0 : -1,
      "aria-label": cell.words,
      "data-anwyn-day": cell.date,
      "data-anwyn-shade": cell.shade,
    };
    const style = { "--w": week } as CSSProperties;
    if (!href && !pressable) return <td key={week} style={style} {...shared} />;
    return (
      <td key={week} style={style}>
        {href ? (
          <a href={href({ date: cell.date, count: cell.count })} {...shared} />
        ) : (
          <button type="button" {...shared} />
        )}
      </td>
    );
  };

  return (
    <table
      role="grid"
      aria-label={label}
      className="anwyn-activity-grid"
      onKeyDown={state.onKeyDown}
      onClick={state.onClick}
      onFocus={state.onFocus}
    >
      <thead aria-hidden="true">
        <tr>
          <td />
          {weeks.map((_, week) => {
            const name = named.find((start) => start.column === week);
            const begins = starts.some((start) => start.column === week);
            return (
              <th key={week} data-anwyn-week="" data-anwyn-month={begins ? "" : undefined}>
                {name ? <span>{words.months[name.month - 1]}</span> : null}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 7 }, (_, row) => (
          <tr key={row}>
            <th scope="row">
              <span style={srOnly}>{words.weekdays[(weekStart + row) % 7].long}</span>
            </th>
            {weeks.map((week, column) => {
              const cell = cells.get(week[row]);
              return cell ? day(cell, column) : <td key={column} />;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
