// What stands round the grid: the weekday names at its side and the legend with its buttons.
import type { ReactElement } from "react";
import type { DayWords } from "../internal/day-context";
import type { ActivityLabels } from "./types";

/** Monday, Wednesday and Friday are written; the others show only while their row is touched. */
const WRITTEN = [1, 3, 5];

export function Weekdays({ words, weekStart }: DayWords): ReactElement {
  return (
    <div className="anwyn-activity-side" aria-hidden="true">
      {Array.from({ length: 7 }, (_, row) => {
        const weekday = (weekStart + row) % 7;
        return (
          <span key={row} data-anwyn-row={row} data-anwyn-written={WRITTEN.includes(weekday) ? "" : undefined}>
            <span>{words.weekdays[weekday].short.replace(".", "")}</span>
          </span>
        );
      })}
    </div>
  );
}

interface FootProps {
  labels: ActivityLabels;
  onPage: (way: -1 | 1) => void;
}

export function Foot({ labels, onPage }: FootProps): ReactElement {
  return (
    <div className="anwyn-activity-foot">
      <div className="anwyn-activity-pages">
        {([-1, 1] as const).map((way) => (
          <button
            key={way}
            type="button"
            data-anwyn-page={way < 0 ? "earlier" : "later"}
            aria-label={way < 0 ? labels.earlier : labels.later}
            onClick={() => onPage(way)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={way < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
            </svg>
          </button>
        ))}
      </div>
      <div className="anwyn-activity-legend" aria-hidden="true">
        <span>{labels.less}</span>
        {[0, 1, 2, 3, 4].map((shade) => (
          <i key={shade} data-anwyn-shade={shade} />
        ))}
        <span>{labels.more}</span>
      </div>
    </div>
  );
}
