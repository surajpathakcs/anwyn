import type { CSSProperties, ReactElement } from "react";
import type { DayWords } from "../internal/day-context";
import { partOfDay, timesOf, type Part, type Slot } from "./slots";
import type { BookingLabels } from "./types";
import type { BookingState } from "./use-booking";

interface TimesProps {
  slots: readonly Slot[];
  locale: string;
  zone: string;
  labels: BookingLabels;
  onPick: (at: number, button: HTMLElement) => void;
}

const PARTS: readonly Part[] = ["morning", "afternoon", "evening"];

export function Times({ slots, locale, zone, labels, onPick }: TimesProps): ReactElement {
  if (!slots.length) return <p className="anwyn-book-note">{labels.noTimes}</p>;
  const texts = timesOf(
    slots.map((slot) => slot.at),
    locale,
    zone,
  );
  // All of them arrive within 200 ms.
  const step = Math.min(18, 200 / Math.max(1, slots.length - 1));
  const grouped = slots.length > 6;
  const groups = grouped ? PARTS : [null];

  return (
    <>
      {groups.map((part) => {
        const own = slots.map((slot, i) => ({ ...slot, i })).filter((s) => !part || partOfDay(s.hour) === part);
        if (!own.length) return null;
        return (
          <div key={part ?? "all"}>
            {part ? <h4 className="anwyn-book-part">{labels[part]}</h4> : null}
            <div className="anwyn-book-times">
              {own.map(({ at, i }) => (
                <button
                  key={at}
                  type="button"
                  className="anwyn-book-time"
                  data-anwyn-at={at}
                  style={{ "--anwyn-book-delay": `${Math.round(i * step)}ms` } as CSSProperties}
                  onClick={(event) => onPick(at, event.currentTarget)}
                >
                  {texts[i]}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** The chosen day and its times, folding open under the week. */
export function TimesPanel({
  state,
  tongue,
  labels,
}: {
  state: BookingState;
  tongue: DayWords;
  labels: BookingLabels;
}): ReactElement {
  const { view, day, zone, refused } = state;
  return (
    <div
      className="anwyn-book-fold anwyn-book-panel"
      data-anwyn-folded={view === "times" ? undefined : ""}
      hidden={view !== "month" && view !== "times"}
    >
      <div inert={view !== "times"}>
        <h3 className="anwyn-book-date" tabIndex={-1}>
          {tongue.words.full(day)}
        </h3>
        {refused ? <p className="anwyn-book-gone">{labels.gone}</p> : null}
        <Times key={day} slots={state.times} locale={tongue.locale} zone={zone} labels={labels} onPick={state.pick} />
      </div>
    </div>
  );
}
