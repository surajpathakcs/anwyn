// A month to choose a day from, or two ends.
import { useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { localToday, type DayWords } from "../internal/day-context";
import { moveDay } from "../internal/day-keys";
import { addToMonth, firstOfMonth, isDay, monthGrid, monthOf, partsOf, type Day } from "../internal/days";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Sign } from "./sign";

interface MonthProps {
  days: DayWords;
  /** The day or the two ends that are chosen now. */
  chosen: readonly Day[];
  previous: string;
  next: string;
  onChoose: (day: Day) => void;
}

export function Month({ days, chosen, previous, next, onChoose }: MonthProps): ReactElement {
  const { words, weekStart } = days;
  const grid = useRef<HTMLDivElement>(null);
  const [today] = useState(localToday);
  const [at, setAt] = useState<Day>(() => {
    const first = chosen.at(-1);
    return first !== undefined && isDay(first) ? first : today;
  });
  /** Whether the focus follows `at`. Paging by the buttons leaves it on them. */
  const follows = useRef(false);
  const month = monthOf(at);

  useIsoLayoutEffect(() => {
    if (follows.current) grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
    follows.current = false;
  }, [at]);

  const page = (by: number): void => {
    const to = addToMonth(month, by);
    if (to === month) return;
    setAt(firstOfMonth(to));
    const el = grid.current;
    if (!el || !("animate" in el) || prefersReducedMotion()) return;
    const side = getComputedStyle(el).direction === "rtl" ? -by : by;
    el.animate(
      { opacity: [0, 1], translate: [`${side * 10}px 0`, "0 0"] },
      { duration: 220, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
    );
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const to = moveDay(event.key, at, { shift: event.shiftKey, weekStart, rtl });
    // Past the last year there is.
    if (to === null) return;
    event.preventDefault();
    if (!to || to === at) return;
    follows.current = true;
    setAt(to);
  };

  const [from, to = from] = [...chosen].sort();
  return (
    <div className="anwyn-filters-days">
      <div className="anwyn-filters-month">
        <button type="button" aria-label={previous} onClick={() => page(-1)}>
          <Sign is="back" />
        </button>
        <span aria-live="polite">{words.title(month)}</span>
        <button type="button" aria-label={next} onClick={() => page(1)}>
          <Sign is="on" />
        </button>
      </div>
      <div ref={grid} role="grid" aria-label={words.title(month)} onKeyDown={onKeyDown}>
        <div role="row" className="anwyn-filters-week">
          {Array.from({ length: 7 }, (_, i) => words.weekdays[(weekStart + i) % 7]).map((day, i) => (
            <span key={i} role="columnheader" className="anwyn-filters-weekday">
              <span aria-hidden="true">{day.short}</span>
              <span style={srOnly}>{day.long}</span>
            </span>
          ))}
        </div>
        {monthGrid(month, weekStart).map((week, w) => (
          <div key={w} role="row" className="anwyn-filters-week">
            {week.map((day, i) => {
              if (!day) return <div key={i} role="gridcell" />;
              const isEnd = day === from || day === to;
              return (
                <div
                  key={day}
                  role="gridcell"
                  aria-selected={isEnd}
                  data-anwyn-within={from !== to && day >= from && day <= to ? "" : undefined}
                >
                  <button
                    type="button"
                    className="anwyn-filters-day"
                    tabIndex={day === at ? 0 : -1}
                    data-anwyn-end={isEnd ? "" : undefined}
                    aria-label={words.full(day)}
                    aria-current={day === today ? "date" : undefined}
                    onClick={() => onChoose(day)}
                  >
                    {partsOf(day).date}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
