import { useRef, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDayWords } from "../internal/day-context";
import { srOnly } from "../internal/sr-only";
import { Head } from "./head";
import { LABELS } from "./labels";
import { MonthGrid, NothingFree } from "./month";
import { Summary } from "./summary";
import { TimesPanel } from "./times";
import type { BookingProps } from "./types";
import { useBooking } from "./use-booking";
import { useFocus } from "./use-focus";
import { useHeight } from "./use-height";
import { ZoneLine } from "./zone";

/** Choose a day, then a time, then confirm. The month folds to the chosen week. */
export function Booking({
  slots,
  duration,
  title,
  onBook,
  children,
  month,
  defaultMonth,
  onMonthChange,
  loading = false,
  timeZone,
  locale,
  weekStart,
  labels: given,
  theme = "auto",
  className,
  onPointerDownCapture,
  onKeyDownCapture,
  ref,
  ...rest
}: BookingProps): ReactElement {
  const labels = { ...LABELS, ...given };
  const tongue = useDayWords(locale, weekStart);
  const { root, focusOn } = useFocus();
  const state = useBooking(
    { slots, duration, onBook, month, defaultMonth, onMonthChange, loading, timeZone },
    labels,
    tongue,
    focusOn,
  );
  const { view, shown, day, at } = state;
  const body = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useHeight(body, content);

  return (
    <div
      role="group"
      aria-label={title}
      {...rest}
      ref={ref}
      className={cx("anwyn-book", className)}
      data-anwyn-theme={theme}
      data-anwyn-step={view}
      onPointerDownCapture={(event) => {
        onPointerDownCapture?.(event);
        event.currentTarget.setAttribute("data-anwyn-pointed", "");
      }}
      onKeyDownCapture={(event) => {
        onKeyDownCapture?.(event);
        event.currentTarget.removeAttribute("data-anwyn-pointed");
      }}
    >
      <div ref={root}>
        <div ref={body} className="anwyn-book-body">
          <div ref={content} className="anwyn-book-content">
            <div hidden={view !== "month" && view !== "times"} aria-busy={loading || undefined}>
              <Head state={state} words={tongue.words} labels={labels} />
              <p className="anwyn-book-duration">
                {title} · {labels.duration(state.minutes)}
              </p>
              <div className="anwyn-book-month" data-anwyn-loading={loading ? "" : undefined}>
                <MonthGrid
                  month={shown}
                  tongue={tongue}
                  labels={labels}
                  free={state.free}
                  today={state.today}
                  chosen={view === "times" ? day : ""}
                  kept={view === "times" ? state.row : -1}
                  roving={state.roving}
                  onPress={state.press}
                  onKeyDown={state.onKeyDown}
                />
              </div>
              {loading ? <p className="anwyn-book-note">{labels.loading}</p> : null}
              {view === "month" && !loading && shown && !state.inMonth.length ? (
                <NothingFree labels={labels} later={state.later} onJump={state.jump} />
              ) : null}
            </div>
            {day ? <TimesPanel state={state} tongue={tongue} labels={labels} /> : null}
            {at === null ? null : (
              // Kept once made, so that going back to the times loses nothing that was typed.
              <Summary state={state} at={at} title={title} tongue={tongue} labels={labels}>
                {children}
              </Summary>
            )}
          </div>
        </div>
        <ZoneLine state={state} labels={labels} />
      </div>
      <div aria-live="polite" style={srOnly}>
        {state.said}
      </div>
    </div>
  );
}
